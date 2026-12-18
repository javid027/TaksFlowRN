/**
 * Month grid: the pure math behind the calendar. No React, no platform code.
 *
 * Always 6 rows × 7 columns (42 cells), the layout both Apple Calendar and the
 * Material date picker use. A fixed height means the grid doesn't jump when
 * you move between 4-, 5- and 6-week months.
 *
 * `weekStartsOn`: 0 = Sunday, 1 = Monday. It's a user preference (Settings,
 * Phase 8), so it's a parameter here rather than hard-coded.
 */
import { addDays, dayKey, isSameDay, startOfMonth } from '@/core/date/days';

export type WeekStart = 0 | 1;

export interface DayCellModel {
  key: string;
  date: Date;
  inMonth: boolean;
  isToday: boolean;
}

export function buildMonthGrid(month: Date, today: Date, weekStartsOn: WeekStart): DayCellModel[] {
  const first = startOfMonth(month);
  // How many cells before the 1st belong to the previous month.
  const leading = (first.getDay() - weekStartsOn + 7) % 7;
  const gridStart = addDays(first, -leading);

  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(gridStart, i);
    return { key: dayKey(date), date, inMonth: date.getMonth() === first.getMonth(), isToday: isSameDay(date, today) };
  });
}

/** Localized narrow weekday labels in grid order, e.g. ["S","M","T",…] or ["M","T","W",…]. */
export function weekdayLabels(weekStartsOn: WeekStart, locale?: string): { short: string; long: string }[] {
  // Jan 4 2026 is a Sunday: a fixed reference week to format from.
  const sunday = new Date(2026, 0, 4);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(sunday, (i + weekStartsOn) % 7);
    return {
      short: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(date),
      long: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date),
    };
  });
}

export function formatMonthTitle(month: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month);
}
