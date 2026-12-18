/**
 * Task repository: the ONLY module that knows SQL for tasks and projects.
 *
 * Layering: store (Zustand) → repository → database. The store never writes
 * SQL, and screens never touch the repository. Swapping SQLite for a server
 * later (TanStack Query + an API) would replace this file, not the UI.
 *
 * Row ↔ model mapping lives here because SQLite has no booleans or arrays:
 *  - booleans are INTEGER 0/1,
 *  - subtasks are rows in their own table, re-assembled per task,
 *  - dates stay ISO-8601 TEXT (sortable, timezone-explicit, JSON-friendly).
 *
 * All parameters are BOUND (`?`), never string-interpolated: no SQL injection
 * from task titles like `'); DROP TABLE tasks; --`.
 *
 * Android analogy: a Room `@Dao` + the Repository that wraps it.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from '@/core/database/database';

import type { Priority, Project, Repeat, Subtask, Task } from '../model';

interface ProjectRow {
  id: string;
  name: string;
  color: Project['color'];
  position: number;
  created_at: string;
}

interface TaskRow {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  due_at: string | null;
  has_due_time: number;
  completed_at: string | null;
  project_id: string | null;
  repeat: Repeat;
  reminder_minutes_before: number | null;
  created_at: string;
  updated_at: string;
}

interface SubtaskRow {
  id: string;
  task_id: string;
  title: string;
  done: number;
  position: number;
}

function toProject(row: ProjectRow): Project {
  return { id: row.id, name: row.name, color: row.color };
}

function toTask(row: TaskRow, subtasks: Subtask[]): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    priority: row.priority,
    dueAt: row.due_at,
    hasDueTime: row.has_due_time === 1,
    completedAt: row.completed_at,
    projectId: row.project_id,
    subtasks,
    repeat: row.repeat,
    reminderMinutesBefore: row.reminder_minutes_before,
    createdAt: row.created_at,
  };
}

/** Reads everything once at startup. A to-do list is small (hundreds to low thousands of rows). */
export async function loadAll(db: SQLiteDatabase = getDatabase()): Promise<{ tasks: Task[]; projects: Project[] }> {
  // Three queries instead of a JOIN: no row duplication for tasks with many subtasks.
  const [projectRows, taskRows, subtaskRows] = await Promise.all([
    db.getAllAsync<ProjectRow>('SELECT * FROM projects ORDER BY position, created_at'),
    db.getAllAsync<TaskRow>('SELECT * FROM tasks ORDER BY created_at'),
    db.getAllAsync<SubtaskRow>('SELECT * FROM subtasks ORDER BY task_id, position'),
  ]);

  const subtasksByTask = new Map<string, Subtask[]>();
  for (const s of subtaskRows) {
    const list = subtasksByTask.get(s.task_id) ?? [];
    list.push({ id: s.id, title: s.title, done: s.done === 1 });
    subtasksByTask.set(s.task_id, list);
  }

  return {
    projects: projectRows.map(toProject),
    tasks: taskRows.map((row) => toTask(row, subtasksByTask.get(row.id) ?? [])),
  };
}

async function writeTask(db: SQLiteDatabase, task: Task): Promise<void> {
  // UPSERT: insert, or update every column if the id exists.
  await db.runAsync(
    `INSERT INTO tasks (id, title, notes, priority, due_at, has_due_time, completed_at, project_id,
                        repeat, reminder_minutes_before, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, notes = excluded.notes, priority = excluded.priority,
       due_at = excluded.due_at, has_due_time = excluded.has_due_time,
       completed_at = excluded.completed_at, project_id = excluded.project_id,
       repeat = excluded.repeat, reminder_minutes_before = excluded.reminder_minutes_before,
       updated_at = excluded.updated_at`,
    [
      task.id,
      task.title,
      task.notes,
      task.priority,
      task.dueAt,
      task.hasDueTime ? 1 : 0,
      task.completedAt,
      task.projectId,
      task.repeat,
      task.reminderMinutesBefore,
      task.createdAt,
      new Date().toISOString(),
    ],
  );
  // Subtasks are owned by the task: replace the whole set (simple, and the list is tiny).
  await db.runAsync('DELETE FROM subtasks WHERE task_id = ?', [task.id]);
  for (const [position, s] of task.subtasks.entries()) {
    await db.runAsync('INSERT INTO subtasks (id, task_id, title, done, position) VALUES (?, ?, ?, ?, ?)', [
      s.id,
      task.id,
      s.title,
      s.done ? 1 : 0,
      position,
    ]);
  }
}

/** Saves tasks atomically: all rows (and their subtasks) or none. */
export async function saveTasks(tasks: readonly Task[], db: SQLiteDatabase = getDatabase()): Promise<void> {
  if (tasks.length === 0) return;
  await db.withTransactionAsync(async () => {
    for (const task of tasks) await writeTask(db, task);
  });
}

/** Subtasks go with it via ON DELETE CASCADE (needs `PRAGMA foreign_keys = ON`). */
export async function deleteTask(id: string, db: SQLiteDatabase = getDatabase()): Promise<void> {
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function saveProject(project: Project, position: number, db: SQLiteDatabase = getDatabase()): Promise<void> {
  await db.runAsync(
    `INSERT INTO projects (id, name, color, position, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, color = excluded.color, position = excluded.position`,
    [project.id, project.name, project.color, position, new Date().toISOString()],
  );
}

/** Its tasks are kept: the FK is ON DELETE SET NULL. */
export async function deleteProject(id: string, db: SQLiteDatabase = getDatabase()): Promise<void> {
  await db.runAsync('DELETE FROM projects WHERE id = ?', [id]);
}

/** Dev seeding: inserts projects first (tasks reference them), in one transaction. */
export async function seed(projects: readonly Project[], tasks: readonly Task[], db: SQLiteDatabase = getDatabase()): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [i, p] of projects.entries()) await saveProject(p, i, db);
    for (const t of tasks) await writeTask(db, t);
  });
}
