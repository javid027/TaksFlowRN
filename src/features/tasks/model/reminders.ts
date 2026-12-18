/**
 * When should a task's reminder fire? Pure, so it's unit-testable and shared
 * by scheduling, the details screen and (later) statistics.
 */
import { isCompleted, type Task } from './task';

/** All-day tasks remind at this local hour on their due day. */
export const ALL_DAY_REMINDER_HOUR = 9;

export function reminderTimeFor(task: Task, now: Date): Date | null {
  if (task.dueAt === null || task.reminderMinutesBefore === null || isCompleted(task)) return null;
  const base = new Date(task.dueAt);
  if (!task.hasDueTime) base.setHours(ALL_DAY_REMINDER_HOUR, 0, 0, 0);
  const at = new Date(base.getTime() - task.reminderMinutesBefore * 60_000);
  return at > now ? at : null; // never schedule into the past
}

/** Stable per-task notification id: rescheduling replaces, cancelling targets exactly one. */
export const reminderIdFor = (taskId: string): string => `task-reminder:${taskId}`;
