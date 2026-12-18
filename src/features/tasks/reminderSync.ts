/**
 * Keeps scheduled OS notifications in sync with the task store.
 *
 * Decoupled on purpose: the store knows nothing about notifications. This
 * module SUBSCRIBES to the store (Zustand's vanilla `subscribe`, which works
 * outside React) and diffs the previous vs next task list:
 *   added / changed task → (re)schedule its reminder (or cancel if none applies)
 *   removed task         → cancel
 * Because the store updates tasks immutably, "changed" is a cheap reference
 * comparison (prev !== next), with no deep equality.
 *
 * Full reconcile (cancel all, schedule the nearest N) runs at startup and when
 * the user toggles reminders, covering anything the OS dropped (reboot, app
 * update, data restore). iOS keeps at most 64 pending local notifications per
 * app, so we schedule only the nearest MAX_SCHEDULED.
 *
 * Android analogy: a WorkManager/AlarmManager scheduler observing the
 * repository's Flow. Flutter analogy: a Riverpod `listen` that calls
 * flutter_local_notifications.
 */
import * as Notifications from 'expo-notifications';
import { Alert, Linking } from 'react-native';

import { formatDueLabel } from '@/core/date/relative';
import { getNotificationPermission, REMINDER_CHANNEL_ID, requestNotificationPermission } from '@/core/notifications/notificationService';
import { getPreference } from '@/core/storage/preferences';

import { reminderIdFor, reminderTimeFor, type Task } from './model';
import { useTaskStore } from './store/taskStore';

const MAX_SCHEDULED = 50;

async function remindersAllowed(): Promise<boolean> {
  return getPreference('notifications.enabled') && (await getNotificationPermission()) === 'granted';
}

async function schedule(task: Task, at: Date): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: reminderIdFor(task.id),
    content: {
      title: task.title,
      body: task.dueAt ? `Due ${formatDueLabel(task.dueAt, task.hasDueTime, new Date())}` : 'Reminder',
      // Read back when the user taps the notification → open this task.
      data: { taskId: task.id },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: REMINDER_CHANNEL_ID },
  });
}

async function syncOne(task: Task): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(reminderIdFor(task.id));
  const at = reminderTimeFor(task, new Date());
  if (at) await schedule(task, at);
}

/** Cancel everything, then schedule the nearest upcoming reminders. */
export async function reconcileReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await remindersAllowed())) return;
  const now = new Date();
  const upcoming = useTaskStore
    .getState()
    .tasks.map((task) => ({ task, at: reminderTimeFor(task, now) }))
    .filter((x): x is { task: Task; at: Date } => x.at !== null)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_SCHEDULED);
  for (const { task, at } of upcoming) await schedule(task, at);
}

let unsubscribe: (() => void) | null = null;
let queue: Promise<void> = Promise.resolve();

/** Starts incremental syncing. Idempotent. */
export function startReminderSync(): void {
  if (unsubscribe) return;
  unsubscribe = useTaskStore.subscribe((state, prev) => {
    if (state.tasks === prev.tasks || prev.status !== 'ready') return;
    const before = new Map(prev.tasks.map((t) => [t.id, t]));
    const after = new Map(state.tasks.map((t) => [t.id, t]));
    const changed = state.tasks.filter((t) => before.get(t.id) !== t);
    const removed = prev.tasks.filter((t) => !after.has(t.id));

    // Serialize OS calls so a quick edit-then-delete can't interleave.
    queue = queue
      .then(async () => {
        for (const t of removed) await Notifications.cancelScheduledNotificationAsync(reminderIdFor(t.id));
        if (changed.length === 0 || !(await remindersAllowed())) return;
        for (const t of changed) await syncOne(t);
      })
      .catch((error: unknown) => console.warn('[reminderSync]', error));
  });
}

/**
 * Called right after the user saves a task WITH a reminder: the moment the
 * permission request makes sense. Asks once; if the OS won't ask again, offers
 * the system Settings page. Silent if the user turned reminders off in-app.
 */
export async function ensureReminderPermission(): Promise<void> {
  if (!getPreference('notifications.enabled')) return;
  const state = await requestNotificationPermission();
  if (state === 'granted') {
    await reconcileReminders();
  } else if (state === 'blocked') {
    Alert.alert('Reminders are off', 'Allow notifications for TaskFlow in system Settings to get task reminders.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => void Linking.openSettings() },
    ]);
  }
}
