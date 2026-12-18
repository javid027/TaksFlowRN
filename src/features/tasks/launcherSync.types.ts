import type { Task } from './model';

/**
 * Home-screen integration: launcher shortcuts + the "Today" widget.
 * Android: TaskflowAndroid (Kotlin, Phase 11). iOS: Phase 12.
 */
export interface LauncherSync {
  /** Start mirroring the task store to shortcuts/widget. Idempotent; call once the store is ready. */
  start(): void;
  /** A task's details were opened: offer it as a recent-task shortcut. */
  taskOpened(task: Task): void;
}
