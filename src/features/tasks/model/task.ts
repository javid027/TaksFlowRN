/**
 * Task domain model: plain TypeScript, no React, no React Native.
 *
 * Shape decisions (they carry through Phases 5–9):
 *  - `dueAt` is an ISO-8601 instant or null; `hasDueTime` says whether the
 *    time part is meaningful. "Due Dec 24" (all-day) and "Due Dec 24 at 15:00"
 *    are different tasks: Reminders and Google Tasks model it the same way.
 *  - `completedAt` (instant | null) rather than a boolean: statistics
 *    (Phase 9) need *when* a task was completed for streaks and weekly charts.
 *  - Dates are strings, not `Date`s: the model is serializable as-is to
 *    SQLite rows, JSON export and Zustand persistence.
 *
 * Android analogy: a Kotlin `data class` in the domain layer.
 * Flutter analogy: a freezed/immutable model class.
 */
import type { Priority } from '@/core/theme';

export type { Priority };

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

/** Recurrence rule. Kept as a small enum on purpose: covers what a to-do app needs, without RRULE complexity. */
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  dueAt: string | null;
  hasDueTime: boolean;
  completedAt: string | null;
  projectId: string | null;
  subtasks: Subtask[];
  repeat: Repeat;
  /** Minutes before `dueAt` to remind; null = no reminder. Scheduled in Phase 8. */
  reminderMinutesBefore: number | null;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  /** Brand-palette key, not a raw color: rendering maps it per scheme. */
  color: 'indigo' | 'teal' | 'amber' | 'pink';
}

export const isCompleted = (task: Task): boolean => task.completedAt !== null;

/** Priority order for sorting: high first. */
export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2, none: 3 };
