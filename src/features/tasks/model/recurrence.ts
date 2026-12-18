/**
 * Recurrence: given a due instant and a rule, compute the next due instant.
 * Pure, local-time calendar arithmetic (so "every day at 9:00" stays 9:00
 * across DST changes).
 *
 * Completion semantics (same as Apple Reminders and Google Tasks): completing a
 * repeating task marks THIS occurrence done and creates the next one. History
 * is preserved for statistics.
 */
import { addDays } from '@/core/date/days';

import type { Repeat } from './task';

export const REPEAT_LABELS: Record<Repeat, string> = {
  none: 'Never',
  daily: 'Every day',
  weekdays: 'Weekdays',
  weekly: 'Every week',
  monthly: 'Every month',
};

export function nextDueDate(dueAt: Date, repeat: Exclude<Repeat, 'none'>): Date {
  switch (repeat) {
    case 'daily':
      return addDays(dueAt, 1);
    case 'weekly':
      return addDays(dueAt, 7);
    case 'weekdays': {
      let next = addDays(dueAt, 1);
      while (next.getDay() === 0 || next.getDay() === 6) next = addDays(next, 1);
      return next;
    }
    case 'monthly': {
      // Jan 31 + 1 month = Feb 28/29, not Mar 3: clamp to the target month's length.
      const next = new Date(dueAt);
      const day = next.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + 1);
      const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      next.setDate(Math.min(day, lastDay));
      return next;
    }
  }
}
