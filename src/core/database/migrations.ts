/**
 * Versioned schema migrations.
 *
 * SQLite stores a free integer in the database header: `PRAGMA user_version`.
 * It starts at 0. Each entry below moves the schema from version N to N+1.
 * At startup we run every migration whose index ≥ the stored version, in one
 * transaction each, then bump user_version. Migrations are append-only:
 * never edit a shipped migration, add a new one.
 *
 * Android analogy: Room's `@Database(version = N)` + `Migration(N, N+1)`.
 * Flutter analogy: sqflite's `onCreate` / `onUpgrade(db, old, new)`.
 */

export const MIGRATIONS: readonly string[] = [
  // v1: initial schema.
  `
  CREATE TABLE projects (
    id          TEXT PRIMARY KEY NOT NULL,
    name        TEXT NOT NULL,
    color       TEXT NOT NULL,
    position    INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE tasks (
    id                      TEXT PRIMARY KEY NOT NULL,
    title                   TEXT NOT NULL,
    notes                   TEXT NOT NULL DEFAULT '',
    priority                TEXT NOT NULL CHECK (priority IN ('none','low','medium','high')),
    due_at                  TEXT,
    has_due_time            INTEGER NOT NULL DEFAULT 0,
    completed_at            TEXT,
    -- Deleting a project keeps its tasks: the FK sets project_id to NULL.
    project_id              TEXT REFERENCES projects(id) ON DELETE SET NULL,
    repeat                  TEXT NOT NULL DEFAULT 'none',
    reminder_minutes_before INTEGER,
    created_at              TEXT NOT NULL,
    updated_at              TEXT NOT NULL
  );

  CREATE TABLE subtasks (
    id        TEXT PRIMARY KEY NOT NULL,
    -- Deleting a task deletes its subtasks.
    task_id   TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    title     TEXT NOT NULL,
    done      INTEGER NOT NULL DEFAULT 0,
    position  INTEGER NOT NULL
  );

  -- Indexes for the queries the app runs (Calendar, Statistics, details).
  CREATE INDEX idx_tasks_due_at       ON tasks(due_at);
  CREATE INDEX idx_tasks_completed_at ON tasks(completed_at);
  CREATE INDEX idx_tasks_project_id   ON tasks(project_id);
  CREATE INDEX idx_subtasks_task_id   ON subtasks(task_id, position);
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;
