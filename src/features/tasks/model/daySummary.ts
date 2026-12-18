/**
 * Per-day task summaries for calendar indicators, computed in ONE pass over
 * all tasks (O(n)) instead of filtering per cell (O(42·n)).
 */
import { dayKey } from '@/core/date/days';

import { compareTasks, isOverdue } from './selectors';
import { isCompleted, type Task } from './task';

export type DayIndicator = 'none' | 'open' | 'high' | 'overdue' | 'done';

export interface DaySummary {
  total: number;
  open: number;
  indicator: DayIndicator;
}

export function summarizeByDay(tasks: readonly Task[], now: Date): Map<string, DaySummary> {
  const raw = new Map<string, { total: number; open: number; high: boolean; overdue: boolean }>();

  for (const task of tasks) {
    if (task.dueAt === null) continue;
    const due = new Date(task.dueAt);
    const key = dayKey(due);
    const entry = raw.get(key) ?? { total: 0, open: 0, high: false, overdue: false };
    entry.total += 1;
    if (!isCompleted(task)) {
      entry.open += 1;
      if (task.priority === 'high') entry.high = true;
      // Same rule as the list labels (selectors.isOverdue), so a timed task that
      // passed earlier TODAY marks today red too. Found on the emulator: a red
      // "2:25 PM" label sat above a blue dot.
      if (isOverdue(task, now)) entry.overdue = true;
    }
    raw.set(key, entry);
  }

  const result = new Map<string, DaySummary>();
  for (const [key, e] of raw) {
    // Precedence: overdue > high priority > open > all done.
    const indicator: DayIndicator = e.open === 0 ? 'done' : e.overdue ? 'overdue' : e.high ? 'high' : 'open';
    result.set(key, { total: e.total, open: e.open, indicator });
  }
  return result;
}

export function selectTasksOnDay(tasks: readonly Task[], day: Date): Task[] {
  const key = dayKey(day);
  return tasks.filter((t) => t.dueAt !== null && dayKey(new Date(t.dueAt)) === key).sort(compareTasks);
}
