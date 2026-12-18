/**
 * Test data builders. A test states only the fields it cares about; the rest
 * are valid defaults. Local-time helpers keep tests readable ("Dec 17, 15:00").
 */
import type { Task } from '@/features/tasks/model';

let seq = 0;

export function makeTask(overrides: Partial<Task> = {}): Task {
  seq += 1;
  return {
    id: `t${seq}`,
    title: `Task ${seq}`,
    notes: '',
    priority: 'none',
    dueAt: null,
    hasDueTime: false,
    completedAt: null,
    projectId: null,
    subtasks: [],
    repeat: 'none',
    reminderMinutesBefore: null,
    createdAt: new Date(2026, 0, 1).toISOString(),
    ...overrides,
  };
}

/** Local time (month is 1-based here, unlike Date). */
export function at(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

/** ISO string of a local time. */
export function iso(year: number, month: number, day: number, hour = 0, minute = 0): string {
  return at(year, month, day, hour, minute).toISOString();
}
