/**
 * Task store: Zustand in memory, SQLite on disk (Phase 6).
 *
 * Data flow ("write-through, optimistic"):
 *
 *   action ──► setState (memory)  ──► UI re-renders immediately
 *          └─► enqueueWrite(repo.save…) ──► SQLite (background thread, serialized)
 *
 *   app start ──► hydrateTaskStore(): migrate → (dev) seed → loadAll → status 'ready'
 *
 * Memory is what the UI reads (synchronous, no loading states per screen).
 * SQLite is the durable source of truth: if a write fails, we reload from it.
 *
 * Public API (`useTaskStore`, `taskActions`, selectors) is unchanged from Phase 5,
 * except the store now has a `status` for the startup gate.
 *
 * Android analogy: Room as single source of truth with an in-memory
 * StateFlow cache. Here the cache is written first for instant UI, which is
 * the "optimistic update" pattern you'd use with a network backend.
 */
import { create } from 'zustand';

import { addDays, startOfDay } from '@/core/date/days';
import { migrateDatabase } from '@/core/database/database';
import { enqueueWrite, onWriteError } from '@/core/database/writeQueue';

import * as repo from '../data/taskRepository';
import { createSampleTasks, SAMPLE_PROJECTS } from '../data/sampleTasks';
import { nextDueDate, type Project, type Task } from '../model';

export type StoreStatus = 'loading' | 'ready' | 'error';

export interface TaskState {
  status: StoreStatus;
  error: string | null;
  tasks: Task[];
  projects: Project[];
}

/** Fields a user edits. The store owns id, createdAt and completedAt. */
export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'completedAt'>;

export const useTaskStore = create<TaskState>()(() => ({
  status: 'loading',
  error: null,
  tasks: [],
  projects: [],
}));

const { setState, getState } = useTaskStore;

// ---------- startup ----------

let hydration: Promise<void> | null = null;

/** Idempotent: concurrent/duplicate calls share one run (React StrictMode mounts effects twice). */
export function hydrateTaskStore(): Promise<void> {
  hydration ??= (async () => {
    try {
      const { created } = await migrateDatabase();
      // Dev builds start with demo data so every screen has something to show.
      // Release builds start empty: a new user's list is theirs.
      if (created && __DEV__) {
        await repo.seed(SAMPLE_PROJECTS, createSampleTasks(new Date()));
      }
      const { tasks, projects } = await repo.loadAll();
      setState({ status: 'ready', error: null, tasks, projects });
    } catch (error) {
      hydration = null; // allow retry
      setState({ status: 'error', error: error instanceof Error ? error.message : String(error) });
    }
  })();
  return hydration;
}

// A failed write means memory and disk may disagree: disk wins.
onWriteError(async (error) => {
  console.error('[taskStore] write failed, reloading from database', error);
  try {
    const { tasks, projects } = await repo.loadAll();
    setState({ tasks, projects });
  } catch (reloadError) {
    setState({ status: 'error', error: String(reloadError) });
  }
});

// ---------- helpers ----------

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function findTask(id: string): Task | undefined {
  return getState().tasks.find((t) => t.id === id);
}

/** Update one task in memory and persist the result. */
function changeTask(id: string, change: (task: Task) => Task): void {
  setState((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? change(t) : t)) }));
  const updated = findTask(id);
  if (updated) void enqueueWrite(() => repo.saveTasks([updated]));
}

function nextOccurrence(task: Task): Task | null {
  if (task.repeat === 'none' || task.dueAt === null) return null;
  return {
    ...task,
    id: newId('t'),
    dueAt: nextDueDate(new Date(task.dueAt), task.repeat).toISOString(),
    completedAt: null,
    subtasks: task.subtasks.map((s) => ({ ...s, id: newId('s'), done: false })),
    createdAt: new Date().toISOString(),
  };
}

// ---------- actions ----------

export const taskActions = {
  toggleComplete(id: string): void {
    const task = findTask(id);
    if (!task) return;
    if (task.completedAt) {
      changeTask(id, (t) => ({ ...t, completedAt: null }));
      return;
    }
    const completed: Task = { ...task, completedAt: new Date().toISOString() };
    const next = nextOccurrence(task);
    setState((s) => ({ tasks: [...s.tasks.map((t) => (t.id === id ? completed : t)), ...(next ? [next] : [])] }));
    // One transaction: completing and spawning the next occurrence succeed or fail together.
    void enqueueWrite(() => repo.saveTasks(next ? [completed, next] : [completed]));
  },

  toggleSubtask(taskId: string, subtaskId: string): void {
    changeTask(taskId, (t) => ({ ...t, subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)) }));
  },

  addQuickTask(title: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    taskActions.createTask({
      title: trimmed,
      notes: '',
      priority: 'none',
      dueAt: startOfDay(new Date()).toISOString(),
      hasDueTime: false,
      projectId: null,
      subtasks: [],
      repeat: 'none',
      reminderMinutesBefore: null,
    });
  },

  createTask(input: TaskInput): string {
    const task: Task = { ...input, id: newId('t'), completedAt: null, createdAt: new Date().toISOString() };
    setState((s) => ({ tasks: [...s.tasks, task] }));
    void enqueueWrite(() => repo.saveTasks([task]));
    return task.id;
  },

  updateTask(id: string, input: TaskInput): void {
    changeTask(id, (t) => ({ ...t, ...input }));
  },

  /**
   * "Move to tomorrow": the due DATE becomes tomorrow, the time of day is kept
   * (calendar-day math, so DST-safe). A task without a date becomes all-day tomorrow.
   *
   * Phase 10 fix: this used to be `postponeTask(id, days)` = "due date + 1 day".
   * The swipe test on the emulator showed why that's wrong for the label: a task
   * overdue since yesterday moved to *today*, not tomorrow.
   */
  moveToTomorrow(id: string): void {
    const tomorrow = addDays(startOfDay(new Date()), 1);
    changeTask(id, (t) => {
      if (t.dueAt === null || !t.hasDueTime) return { ...t, dueAt: tomorrow.toISOString(), hasDueTime: false };
      const due = new Date(t.dueAt);
      const next = new Date(tomorrow);
      next.setHours(due.getHours(), due.getMinutes(), 0, 0);
      return { ...t, dueAt: next.toISOString() };
    });
  },

  deleteTask(id: string): Task | undefined {
    const removed = findTask(id);
    setState((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
    void enqueueWrite(() => repo.deleteTask(id));
    return removed;
  },

  duplicateTask(id: string): string | undefined {
    const source = findTask(id);
    if (!source) return undefined;
    const { id: _id, createdAt: _c, completedAt: _d, ...input } = source;
    // Subtasks need fresh ids: they're primary keys in their own table.
    return taskActions.createTask({
      ...input,
      title: `${source.title} (copy)`,
      subtasks: source.subtasks.map((s) => ({ ...s, id: newId('s') })),
    });
  },

  createProject(name: string): void {
    const trimmed = name.trim();
    if (!trimmed) return;
    const palette: Project['color'][] = ['indigo', 'teal', 'amber', 'pink'];
    const { projects } = getState();
    const project: Project = { id: newId('p'), name: trimmed, color: palette[projects.length % palette.length] ?? 'indigo' };
    setState({ projects: [...projects, project] });
    void enqueueWrite(() => repo.saveProject(project, projects.length));
  },

  /**
   * Insert-or-replace by id, one transaction. Used by the dev "sample history"
   * seeder today; the same shape an import feature would need.
   */
  upsertTasks(incoming: readonly Task[]): void {
    if (incoming.length === 0) return;
    const byId = new Map(incoming.map((t) => [t.id, t]));
    setState((s) => {
      const kept = s.tasks.filter((t) => !byId.has(t.id));
      return { tasks: [...kept, ...incoming] };
    });
    void enqueueWrite(() => repo.saveTasks(incoming));
  },

  deleteProject(id: string): void {
    setState((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)),
    }));
    // The FK's ON DELETE SET NULL does the same to the task rows on disk.
    void enqueueWrite(() => repo.deleteProject(id));
  },
};

// Stable selectors (module-level functions).
export const selectTasks = (s: TaskState): Task[] => s.tasks;
export const selectProjects = (s: TaskState): Project[] => s.projects;
export const selectStatus = (s: TaskState): StoreStatus => s.status;
