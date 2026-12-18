/**
 * The iOS "Today" widget's timeline, computed in JS.
 *
 * WidgetKit doesn't run our code on a schedule; it shows a list of
 * (date → content) entries we hand it. So instead of re-implementing
 * "today/overdue" in the widget (Android's Kotlin had to), we precompute an
 * entry for every moment the answer changes:
 *   - now
 *   - each timed task's due time (it becomes overdue)
 *   - each local midnight (tomorrow's tasks become today's)
 * Each entry carries ready-to-render rows built with the app's own selectors.
 *
 * Pure TypeScript: no React, no native. Unit-testable in Phase 13.
 */
import { addDays, startOfDay } from '@/core/date/days';
import { formatDueLabel } from '@/core/date/relative';
import { isCompleted, isOverdue, selectTodayTasks, type Task } from '@/features/tasks/model';

export interface TodayWidgetRow {
  id: string;
  title: string;
  /** Short label: "3:00 PM" for today, "Yesterday" / "Dec 15" when overdue. */
  label: string;
  overdue: boolean;
}

export interface TodayWidgetProps {
  rows: TodayWidgetRow[];
  total: number;
  overdueCount: number;
}

export interface TimelineEntry {
  date: Date;
  props: TodayWidgetProps;
}

/** Enough rows for systemLarge; the widget trims per family. */
const MAX_ROWS = 8;
/** WidgetKit asks for a new timeline when it runs out; 2 days covers the common case. */
const HORIZON_DAYS = 2;
const MAX_ENTRIES = 24;

/**
 * `locale` defaults to the device's (undefined → Intl default). Tests pass one
 * explicitly: a Phase 13 test caught that "6:00 PM" is "6:00 pm" in other locales.
 */
function rowLabel(task: Task, at: Date, locale?: string): string {
  if (!task.dueAt) return '';
  const due = new Date(task.dueAt);
  if (task.hasDueTime && startOfDay(due).getTime() === startOfDay(at).getTime()) {
    return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(due);
  }
  // Drop the time part for overdue/other days: rows are narrow.
  return formatDueLabel(task.dueAt, false, at, locale);
}

export function widgetPropsAt(tasks: readonly Task[], at: Date, locale?: string): TodayWidgetProps {
  const open = selectTodayTasks(tasks, at).filter((t) => !isCompleted(t));
  const rows = open.slice(0, MAX_ROWS).map((t) => ({
    id: t.id,
    title: t.title,
    label: rowLabel(t, at, locale),
    overdue: isOverdue(t, at),
  }));
  return { rows, total: open.length, overdueCount: open.filter((t) => isOverdue(t, at)).length };
}

export function buildTodayTimeline(tasks: readonly Task[], now: Date, locale?: string): TimelineEntry[] {
  const end = addDays(startOfDay(now), HORIZON_DAYS + 1).getTime();
  const moments = new Set<number>([now.getTime()]);

  for (let d = 1; d <= HORIZON_DAYS; d++) moments.add(addDays(startOfDay(now), d).getTime());
  for (const t of tasks) {
    if (isCompleted(t) || !t.dueAt || !t.hasDueTime) continue;
    // isOverdue is "due < now", so the change is visible just after the due minute.
    const flip = Date.parse(t.dueAt) + 60_000;
    if (flip > now.getTime() && flip < end) moments.add(flip);
  }

  return [...moments]
    .sort((a, b) => a - b)
    .slice(0, MAX_ENTRIES)
    .map((ms) => ({ date: new Date(ms), props: widgetPropsAt(tasks, new Date(ms), locale) }));
}
