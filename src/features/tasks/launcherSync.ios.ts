/**
 * iOS: Home Screen quick actions (Swift module TaskflowIOS) + the "Today"
 * widget (expo-widgets / WidgetKit). Same contract as launcherSync.android.ts.
 *
 *   start      → route a cold-launch quick action, listen for warm ones,
 *                publish "New task" + recent tasks, push the widget timeline
 *   store diff → drop completed/deleted tasks from quick actions, rename,
 *                rebuild the widget timeline (debounced)
 *   taskOpened → move the task to the front of the recent quick actions
 *
 * Differences from Android, by platform design:
 *  - iOS quick actions are ONE list the app replaces wholesale
 *    (UIApplication.shortcutItems), so JS keeps the recent-task order; Android
 *    pushes/evicts shortcuts one at a time.
 *  - A quick action isn't a deep-link intent: iOS calls the AppDelegate with
 *    the item, so the module hands it to JS and JS navigates.
 *  - The widget gets a precomputed TIMELINE, so the widget code makes no date
 *    decisions (Android's Glance widget evaluates "today" at draw time).
 */
import TaskflowIOS, { type QuickAction, type ShortcutTask } from '@modules/taskflow-ios';
import { router } from 'expo-router';

import { buildTodayTimeline } from '@/features/widgets/todayTimeline';
// Explicit .ios: this file is iOS-only, and the widget module has no Android twin
// (Android's widget is the Kotlin/Glance one from Phase 11).
import { todayWidget } from '@/features/widgets/todayWidget.ios';

import { isCompleted, type Task } from './model';
import { useTaskStore } from './store/taskStore';
import type { LauncherSync } from './launcherSync.types';

const MAX_RECENT = 3;
const WIDGET_DEBOUNCE_MS = 400;

let started = false;
let recent: ShortcutTask[] = [];
let widgetTimer: ReturnType<typeof setTimeout> | null = null;

function report(what: string) {
  return (error: unknown) => console.warn(`[launcher] ${what} failed`, error);
}

function openQuickAction(action: QuickAction): void {
  if (action.kind === 'new-task') router.push('/task/new');
  else router.push({ pathname: '/task/[id]', params: { id: action.taskId } });
}

function publishQuickActions(): void {
  TaskflowIOS?.setQuickActions(recent).catch(report('quick actions'));
}

function scheduleWidgetUpdate(): void {
  if (widgetTimer) clearTimeout(widgetTimer);
  widgetTimer = setTimeout(() => {
    widgetTimer = null;
    try {
      todayWidget.updateTimeline(buildTodayTimeline(useTaskStore.getState().tasks, new Date()));
    } catch (error) {
      report('widget timeline')(error);
    }
  }, WIDGET_DEBOUNCE_MS);
}

export const launcherSync: LauncherSync = {
  start() {
    if (started) return;
    started = true;
    scheduleWidgetUpdate();

    const native = TaskflowIOS;
    if (native) {
      native.addListener('onQuickAction', openQuickAction);
      native
        .consumePendingQuickAction()
        .then((action) => action && openQuickAction(action))
        .catch(report('pending quick action'));
      // Quick actions persist across launches: start from what iOS holds.
      native
        .getRecentTaskActions()
        .then((items) => {
          const tasks = new Map(useTaskStore.getState().tasks.map((t) => [t.id, t]));
          recent = items.filter((i) => {
            const t = tasks.get(i.id);
            return t !== undefined && !isCompleted(t);
          });
          publishQuickActions();
        })
        .catch(report('read quick actions'));
    }

    useTaskStore.subscribe((state, prev) => {
      if (state.tasks === prev.tasks || prev.status !== 'ready') return;
      scheduleWidgetUpdate();
      if (recent.length === 0) return;

      const byId = new Map(state.tasks.map((t) => [t.id, t]));
      const next = recent
        .filter((r) => {
          const t = byId.get(r.id);
          return t !== undefined && !isCompleted(t);
        })
        .map((r) => ({ id: r.id, title: byId.get(r.id)?.title ?? r.title }));
      const changed = next.length !== recent.length || next.some((r, i) => r.title !== recent[i]?.title);
      if (changed) {
        recent = next;
        publishQuickActions();
      }
    });
  },

  taskOpened(task: Task) {
    if (!TaskflowIOS || isCompleted(task)) return;
    recent = [{ id: task.id, title: task.title }, ...recent.filter((r) => r.id !== task.id)].slice(0, MAX_RECENT);
    publishQuickActions();
  },
};
