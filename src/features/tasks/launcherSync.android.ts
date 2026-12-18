/**
 * Android: keeps launcher shortcuts and the "Today" widget in step with the store.
 *
 * Same shape as reminderSync: subscribe to the Zustand store (outside React),
 * diff prev vs next by reference, and make a few native calls.
 *
 *   task completed / deleted → remove its shortcut (pinned copies get disabled)
 *   task renamed             → update its shortcut label
 *   any task change          → push a fresh widget snapshot (debounced)
 *
 * The widget snapshot is "incomplete tasks due within the next week". The
 * widget itself picks today's rows at draw time, so it stays right across
 * midnight even if the app isn't opened.
 */
import TaskflowAndroid, { type WidgetTask } from '@modules/taskflow-android';

import { addDays, startOfDay } from '@/core/date/days';

import { compareTasks, isCompleted, type Task } from './model';
import { useTaskStore } from './store/taskStore';
import type { LauncherSync } from './launcherSync.types';

const WIDGET_WINDOW_DAYS = 7;
const WIDGET_MAX_TASKS = 40;
const WIDGET_DEBOUNCE_MS = 400;

function widgetTasks(tasks: readonly Task[], now: Date): WidgetTask[] {
  const until = addDays(startOfDay(now), WIDGET_WINDOW_DAYS + 1).getTime();
  return tasks
    .filter((t) => !isCompleted(t) && t.dueAt !== null && Date.parse(t.dueAt) < until)
    .sort(compareTasks)
    .slice(0, WIDGET_MAX_TASKS)
    .map((t) => ({ id: t.id, title: t.title, dueAt: Date.parse(t.dueAt as string), hasDueTime: t.hasDueTime, priority: t.priority }));
}

function report(what: string) {
  return (error: unknown) => console.warn(`[launcher] ${what} failed`, error);
}

let unsubscribe: (() => void) | null = null;
let widgetTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleWidgetUpdate(): void {
  if (!TaskflowAndroid) return;
  const native = TaskflowAndroid;
  if (widgetTimer) clearTimeout(widgetTimer);
  // Debounced: a recurring-task completion is two store updates in a row;
  // the widget only needs the final state.
  widgetTimer = setTimeout(() => {
    widgetTimer = null;
    native.setWidgetTasks(widgetTasks(useTaskStore.getState().tasks, new Date())).catch(report('widget update'));
  }, WIDGET_DEBOUNCE_MS);
}

export const launcherSync: LauncherSync = {
  start() {
    if (!TaskflowAndroid || unsubscribe) return;
    const native = TaskflowAndroid;
    native.installNewTaskShortcut().catch(report('new-task shortcut'));
    scheduleWidgetUpdate();

    unsubscribe = useTaskStore.subscribe((state, prev) => {
      if (state.tasks === prev.tasks || prev.status !== 'ready') return;
      const before = new Map(prev.tasks.map((t) => [t.id, t]));
      const after = new Set(state.tasks.map((t) => t.id));

      const gone = prev.tasks.filter((t) => !after.has(t.id)).map((t) => t.id);
      const nowDone = state.tasks.filter((t) => isCompleted(t) && before.get(t.id) && !isCompleted(before.get(t.id) as Task)).map((t) => t.id);
      if (gone.length + nowDone.length > 0) native.removeTaskShortcuts([...gone, ...nowDone]).catch(report('remove shortcuts'));

      const renamed = state.tasks.filter((t) => {
        const old = before.get(t.id);
        return old !== undefined && old !== t && old.title !== t.title;
      });
      if (renamed.length > 0) native.updateTaskShortcuts(renamed.map(({ id, title }) => ({ id, title }))).catch(report('rename shortcuts'));

      scheduleWidgetUpdate();
    });
  },

  taskOpened(task) {
    if (!TaskflowAndroid || isCompleted(task)) return;
    TaskflowAndroid.pushTaskShortcut({ id: task.id, title: task.title }).catch(report('push shortcut'));
  },
};
