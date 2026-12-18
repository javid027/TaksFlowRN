/**
 * Human due-date labels: "Today, 3:00 PM", "Tomorrow", "Mon, Dec 21", "Dec 14".
 * Pure and locale-aware via Hermes' Intl. Takes `now` for determinism.
 */
import { formatTime } from './calendarDay';
import { addDays, isSameDay, startOfDay } from './days';

export function formatDueLabel(dueAt: string, hasDueTime: boolean, now: Date, locale?: string): string {
  const due = new Date(dueAt);
  const time = hasDueTime ? `, ${formatTime(due, locale)}` : '';

  if (isSameDay(due, now)) return `Today${time}`;
  if (isSameDay(due, addDays(now, 1))) return `Tomorrow${time}`;
  if (isSameDay(due, addDays(now, -1))) return `Yesterday${time}`;

  const daysAway = Math.round((startOfDay(due).getTime() - startOfDay(now).getTime()) / 86_400_000);
  const options: Intl.DateTimeFormatOptions =
    daysAway > 0 && daysAway < 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' };
  return `${new Intl.DateTimeFormat(locale, options).format(due)}${time}`;
}
