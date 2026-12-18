/**
 * Productivity statistics: pure functions of (tasks, now). No React, no platform.
 *
 * Definitions (stated once, so every screen agrees):
 *  - "completed on day D" = completedAt falls on local day D (when it was done,
 *    not when it was due). That's what streaks and activity measure.
 *  - completion rate (7 days) = of tasks DUE in the last 7 days up to now,
 *    the share that is completed. Measures follow-through on commitments.
 *  - current streak = consecutive days with ≥ 1 completion, ending today, or
 *    yesterday if nothing is done yet today (a streak isn't "broken" at 9 a.m.).
 *
 * Everything is O(n) over tasks plus O(days) over a Map keyed by local day.
 */
import { addDays, dayKey, parseDayKey, startOfDay } from '@/core/date/days';
import { isCompleted, isOverdue, type Task } from '@/features/tasks/model';

import type { WeekStart } from '@/features/calendar/model/monthGrid';

/** Local day key → number of tasks completed that day. */
export function completionsByDay(tasks: readonly Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const key = dayKey(new Date(t.completedAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export interface Totals {
  completed: number;
  pending: number;
  overdue: number;
}

export function totals(tasks: readonly Task[], now: Date): Totals {
  let completed = 0;
  let pending = 0;
  let overdue = 0;
  for (const t of tasks) {
    if (isCompleted(t)) completed += 1;
    else {
      pending += 1;
      if (isOverdue(t, now)) overdue += 1;
    }
  }
  return { completed, pending, overdue };
}

export interface DayBar {
  key: string;
  date: Date;
  count: number;
  isToday: boolean;
}

/** The last 7 days ending today, oldest first. */
export function lastSevenDays(byDay: Map<string, number>, now: Date): DayBar[] {
  const today = startOfDay(now);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const key = dayKey(date);
    return { key, date, count: byDay.get(key) ?? 0, isToday: i === 6 };
  });
}

export interface WeekComparison {
  thisWeek: number;
  lastWeek: number;
  /** Signed difference; null when there's no previous data to compare. */
  delta: number | null;
}

/** Rolling 7-day windows: [today-6 … today] vs [today-13 … today-7]. */
export function compareWeeks(byDay: Map<string, number>, now: Date): WeekComparison {
  const today = startOfDay(now);
  let thisWeek = 0;
  let lastWeek = 0;
  for (let i = 0; i < 14; i++) {
    const count = byDay.get(dayKey(addDays(today, -i))) ?? 0;
    if (i < 7) thisWeek += count;
    else lastWeek += count;
  }
  return { thisWeek, lastWeek, delta: lastWeek === 0 && thisWeek === 0 ? null : thisWeek - lastWeek };
}

export interface CompletionRate {
  done: number;
  due: number;
  /** 0…1, or null when nothing was due (avoid a misleading 0%). */
  ratio: number | null;
}

export function completionRate7d(tasks: readonly Task[], now: Date): CompletionRate {
  const from = addDays(startOfDay(now), -6).getTime();
  const to = now.getTime();
  let due = 0;
  let done = 0;
  for (const t of tasks) {
    if (!t.dueAt) continue;
    const at = new Date(t.dueAt).getTime();
    if (at < from || at > to) continue;
    due += 1;
    if (isCompleted(t)) done += 1;
  }
  return { done, due, ratio: due === 0 ? null : done / due };
}

export interface Streak {
  current: number;
  best: number;
}

export function streaks(byDay: Map<string, number>, now: Date): Streak {
  const today = startOfDay(now);
  // Current: start today if today counts, else yesterday (grace until midnight).
  let cursor = (byDay.get(dayKey(today)) ?? 0) > 0 ? today : addDays(today, -1);
  let current = 0;
  while ((byDay.get(dayKey(cursor)) ?? 0) > 0) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // Best: longest run of consecutive keys. Sort the active days once.
  const days = [...byDay.entries()]
    .filter(([, n]) => n > 0)
    .map(([key]) => key)
    .sort();
  let best = 0;
  let run = 0;
  let expectedNext: string | null = null;
  for (const key of days) {
    run = key === expectedNext ? run + 1 : 1;
    best = Math.max(best, run);
    const day = parseDayKey(key);
    expectedNext = day ? dayKey(addDays(day, 1)) : null;
  }
  return { current, best: Math.max(best, current) };
}

/**
 * 20 weeks ≈ a season. At 12 the full-width cells were ~60 dp and the grid took
 * most of a phone screen; 20 gives ~40 dp cells, still well above a 24 dp target.
 */
export const HEATMAP_WEEKS = 20;

export interface HeatCell {
  key: string;
  date: Date;
  count: number;
  /** 0 = none, 1…4 = quantized intensity. */
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

/**
 * Activity heatmap: `weeks` columns × 7 rows, oldest week first; rows follow the
 * user's week start. Levels are quantized against the busiest day in the window,
 * so the scale adapts to the user (3 tasks can be a "dark" day for one person).
 */
export function activityHeatmap(byDay: Map<string, number>, now: Date, weekStartsOn: WeekStart, weeks = HEATMAP_WEEKS): HeatCell[][] {
  const today = startOfDay(now);
  const offset = (today.getDay() - weekStartsOn + 7) % 7;
  const firstDay = addDays(today, -offset - (weeks - 1) * 7);

  let max = 0;
  for (let i = 0; i < weeks * 7; i++) max = Math.max(max, byDay.get(dayKey(addDays(firstDay, i))) ?? 0);

  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(firstDay, w * 7 + d);
      const key = dayKey(date);
      const count = byDay.get(key) ?? 0;
      const level = count === 0 || max === 0 ? 0 : (Math.max(1, Math.ceil((count / max) * 4)) as 1 | 2 | 3 | 4);
      return { key, date, count, level, future: date > today };
    }),
  );
}
