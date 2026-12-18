# TaskFlow · Phase 6: SQLite & Offline Persistence

No new dependencies: `expo-sqlite` was installed in Phase 3 (onboarding flag). Its native code was already in the build.

---

## A. What this phase adds

```
core/database/
  migrations.ts         append-only list of schema versions (v1 = initial schema)
  database.ts           open (sync, JSI) + migrate via PRAGMA user_version; WAL + foreign keys
  database.constants.ts SCHEMA_VERSION for pure modules
  writeQueue.ts         serialized, ordered background writes + error hook
features/tasks/data/
  taskRepository.ts     the only SQL for tasks/projects: row↔model mapping, UPSERTs, transactions
  exportSnapshot.ts     versioned JSON export (file + share sheet wired in Phase 8)
features/tasks/store/taskStore.ts   hydration + write-through (public API unchanged)
app/_layout.tsx         startup gate: renders the app only after the store is 'ready'
```

**Offline** is a property, not a feature: there's no network layer, so every action works the same with airplane mode on.

## B. React Native architecture

### Data flow
```
action ──► setState (memory) ──► UI re-renders now            (optimistic)
       └─► enqueueWrite(repo.save…) ──► SQLite, native thread   (durable, ordered)

launch ──► hydrateTaskStore(): migrate → (dev) seed → loadAll → status 'ready'
write fails ──► reload from SQLite (disk is the source of truth)
```

### What crosses which boundary
- `openDatabaseSync` → **JSI** call → expo-sqlite (C++ around the bundled SQLite). Synchronous and cheap.
- `getAllAsync` / `runAsync` → the query runs on a **native background thread**; the Promise resolves on the JS thread. The UI thread never waits on SQL.
- With the old bridge, every one of these was an async JSON message. JSI is why a synchronous `openDatabaseSync` (and Phase 3's `getItemSync`) is even possible.

### Schema (v1)
| Table | Notes |
|---|---|
| `projects` | `position` for ordering |
| `tasks` | `project_id REFERENCES projects ON DELETE SET NULL`, `CHECK` on priority, ISO-8601 TEXT dates, 0/1 booleans |
| `subtasks` | `task_id REFERENCES tasks ON DELETE CASCADE`, `position` for order |
| Indexes | `due_at`, `completed_at`, `project_id`, `(task_id, position)`, for Calendar and Statistics queries |

### Migrations
`PRAGMA user_version` (an integer in the DB header) records the applied version. Startup runs each missing migration in its own transaction, then bumps the version. A newer-than-app version throws instead of corrupting data. Add v2 by **appending** to `MIGRATIONS`; never edit a shipped one.

## C. Android-native comparison

| TaskFlow | Room |
|---|---|
| `migrations.ts` + `user_version` | `@Database(version = N)` + `Migration(N-1, N)` (Room also stores the version in `user_version`) |
| `taskRepository.ts` | `@Dao` + Repository |
| Row interfaces + `toTask()` | `@Entity` + `@Relation`/`@Embedded`, or manual mapping |
| `ON CONFLICT DO UPDATE` | `@Upsert` |
| `withTransactionAsync` | `@Transaction` / `withTransaction {}` |
| `writeQueue` | Room's single write executor |
| Hydrate once, then memory | `Flow<List<Task>>` from the DAO, collected into a StateFlow |

Difference: Room's reactive queries re-emit on every table change. Here memory is the live source and SQLite is write-behind, because the whole dataset fits in memory and every screen needs it.

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| expo-sqlite (JSI, native thread) | sqflite (platform channel, async) or drift (FFI + isolates) |
| `migrations.ts` | `openDatabase(version:, onUpgrade:)` |
| write queue | drift's single isolate / `synchronized` lock |
| hydrate gate | `FutureBuilder` around `MaterialApp` |

## E. Files

New: `core/database/{migrations.ts, database.ts, database.constants.ts, writeQueue.ts}`, `features/tasks/data/{taskRepository.ts, exportSnapshot.ts}`.
Changed: `features/tasks/store/taskStore.ts` (hydration, write-through, `status`), `app/_layout.tsx` (startup gate + error retry).

## F. Important code blocks, and decisions verified on the emulator

**1. Foreign keys and the connection trap.** SQLite enforces FKs only if `PRAGMA foreign_keys = ON` *on that connection*, and the pragma is a no-op inside a transaction. `withExclusiveTransactionAsync` opens a **second connection** where FKs are off, so cascades would silently not run. We use `withTransactionAsync` on the main connection and rely on the write queue for ordering.
*Verified:* deleting "Buy groceries" in the app removed its 3 subtask rows on disk.

**2. Atomic multi-row writes.** Completing a repeating task writes the completed occurrence **and** the next one in one transaction.
*Verified:* after completing "Call Mom", the DB holds Dec 16 (completed) and Dec 23 (open, same time).

**3. Ordering.** Each action enqueues its write; writes run strictly in order, so "create then immediately toggle" can't be reordered.

**4. Bound parameters everywhere.** No string-built SQL with user text. The only interpolation is `PRAGMA user_version = ${int}` (PRAGMAs can't be bound; the value is a trusted integer).

**5. Subtask ids are primary keys now.** `duplicateTask` and `nextOccurrence` mint fresh subtask ids. In Phase 5 they reused ids, which would have violated the PK once persisted.

**6. Dev seeding only.** `if (created && __DEV__) seed(...)`: release installs start empty.

*Verified end-to-end:* `pm clear` → fresh DB (`user_version 1`, WAL, 3 tables, seed) → quick-add "Walk the dog" → **force-stop** → relaunch: the task is back from SQLite.

**How to inspect the DB yourself** (debug builds only; `run-as` requires a debuggable app):
```powershell
adb shell run-as com.taskflow.app ls files/SQLite
```
Copy with a binary-safe shell (Git Bash `adb exec-out … > file`; PowerShell `>` re-encodes and corrupts binaries), then open with any SQLite client. Copy `-wal` too, or you'll miss recent writes.

## G. Native vs JavaScript

| Work | Where |
|---|---|
| SQL execution, WAL, fsync | Native background thread (SQLite C library) |
| Opening the DB, reading `user_version` | JSI, synchronous/async |
| Row ↔ model mapping, grouping subtasks | JS |
| Ordering writes, recovery on failure | JS (`writeQueue`) |
| Startup gate | JS (React render) |

## H. Platform differences

None in behaviour: the same SQLite engine and file format on both. Only the sandbox path differs (`/data/data/<pkg>/files/SQLite` vs the app container's `Documents/SQLite`). iOS includes `Documents` in iCloud/iTunes backups by default; Android Auto Backup includes app files unless excluded. Revisit before release (Phase 14) if task data should not be backed up.

## I. Performance notes

- **Startup:** three `SELECT *` queries + grouping. For hundreds of tasks this is single-digit milliseconds; the gate renders a plain background meanwhile.
- **Writes are off the UI path:** memory updates synchronously; SQL runs on a native thread; WAL keeps commits cheap.
- **Subtask replace-all** is O(subtasks) per save, fine for short checklists. A task with thousands of subtasks would want diffing.
- **When to stop hydrating everything:** if data grows to tens of thousands of rows, move list queries to SQL (`WHERE due_at BETWEEN …` using the indexes) and keep only the visible window in memory.

## J. Exercises

1. **Write migration v2.** Add `tasks.attachment_count INTEGER NOT NULL DEFAULT 0`. Install the current build, create data, then ship v2 and confirm data survives. What does `ALTER TABLE` *not* support in SQLite, and how do you do a column rename safely?
2. **Prove the FK trap.** Temporarily switch `saveTasks`/`deleteTask` to `withExclusiveTransactionAsync`. Delete a task with subtasks, pull the DB, count orphan subtasks. Explain.
3. **Simulate a failed write.** Make `repo.saveTasks` throw for titles containing "fail". Watch the store reload from disk. What does the user see? Design a better UX for it (Phase 10 has the undo snackbar).
4. **Downgrade guard.** Set `user_version` to 99 on the device's DB (via a dev-only button). What does the app show, and why is refusing better than continuing?
5. **Query instead of filter.** Write `selectTasksDueBetween(start, end)` as SQL using `idx_tasks_due_at`, and compare with the in-memory selector. When would you switch?
