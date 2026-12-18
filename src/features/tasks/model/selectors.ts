/**
 * Pure selectors over Task[]: derive everything the UI shows.
 *
 * Every function takes `now` explicitly instead of calling `new Date()`
 * inside. That makes them deterministic, so unit tests (Phase 13) can pin
 * "today", and screens can recompute when the day changes.
 *
 * These are the *only* place "what counts as today / overdue / priority"
 * is defined. Home, Tasks, Calendar and Statistics all reuse them: no
 * duplicated business logic.
 */
import { isSameDay, startOfDay } from '@/core/date/days';

import { isCompleted, PRIORITY_RANK, type Task } from './task';

export function isDueOn(task: Task, day: Date): boolean {
  return task.dueAt !== null && isSameDay(new Date(task.dueAt), day);
}

/** Overdue = not completed and due before now (all-day tasks: before today). */
export function isOverdue(task: Task, now: Date): boolean {
  if (isCompleted(task) || task.dueAt === null) return false;
  const due = new Date(task.dueAt);
  return task.hasDueTime ? due < now : due < startOfDay(now);
}

/** Sort: incomplete first, then by due instant (no date last), then priority, then title. */
export function compareTasks(a: Task, b: Task): number {
  const done = Number(isCompleted(a)) - Number(isCompleted(b));
  if (done !== 0) return done;
  const da = a.dueAt ? Date.parse(a.dueAt) : Number.POSITIVE_INFINITY;
  const db = b.dueAt ? Date.parse(b.dueAt) : Number.POSITIVE_INFINITY;
  if (da !== db) return da - db;
  const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (pr !== 0) return pr;
  return a.title.localeCompare(b.title);
}

/** Today's tasks for the dashboard: due today (done or not) + overdue still open. */
export function selectTodayTasks(tasks: readonly Task[], now: Date): Task[] {
  return tasks.filter((t) => isDueOn(t, now) || isOverdue(t, now)).sort(compareTasks);
}

/** Open high-priority tasks that are NOT already in Today, so the two sections never repeat. */
export function selectPriorityTasks(tasks: readonly Task[], now: Date, limit = 3): Task[] {
  return tasks
    .filter((t) => t.priority === 'high' && !isCompleted(t) && !isDueOn(t, now) && !isOverdue(t, now))
    .sort(compareTasks)
    .slice(0, limit);
}

export interface DailyProgress {
  done: number;
  total: number;
  /** 0…1; 0 when there is nothing due. */
  ratio: number;
}

/** Completion for *today's* scope: tasks due today (overdue ones count as open). */
export function selectDailyProgress(tasks: readonly Task[], now: Date): DailyProgress {
  const scope = selectTodayTasks(tasks, now);
  const done = scope.filter(isCompleted).length;
  const total = scope.length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

export type TaskSectionKey = 'overdue' | 'today' | 'upcoming' | 'someday' | 'completed';

export interface TaskSection {
  key: TaskSectionKey;
  title: string;
  data: Task[];
}

const SECTION_TITLES: Record<TaskSectionKey, string> = {
  overdue: 'Overdue',
  today: 'Today',
  upcoming: 'Upcoming',
  someday: 'No date',
  completed: 'Completed',
};

/** Groups for the All Tasks list. Empty sections are dropped. */
export function selectTaskSections(tasks: readonly Task[], now: Date): TaskSection[] {
  const buckets: Record<TaskSectionKey, Task[]> = { overdue: [], today: [], upcoming: [], someday: [], completed: [] };
  for (const task of tasks) {
    if (isCompleted(task)) buckets.completed.push(task);
    else if (isOverdue(task, now)) buckets.overdue.push(task);
    else if (task.dueAt === null) buckets.someday.push(task);
    else if (isDueOn(task, now)) buckets.today.push(task);
    else buckets.upcoming.push(task);
  }
  return (Object.keys(buckets) as TaskSectionKey[])
    .filter((key) => buckets[key].length > 0)
    .map((key) => ({ key, title: SECTION_TITLES[key], data: buckets[key].sort(compareTasks) }));
}
