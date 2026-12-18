/**
 * Starts reminder sync and opens the right task when a notification is tapped.
 *
 * Two paths, because the app may or may not be running:
 *  - warm: app in memory → `addNotificationResponseReceivedListener` fires
 *  - cold: the tap LAUNCHED the app → the response is waiting;
 *          `getLastNotificationResponseAsync()` returns it once, then we clear it
 *          so a later remount doesn't navigate again.
 *
 * Android analogy: handling the PendingIntent in onCreate (cold) and
 * onNewIntent (warm). iOS: UNUserNotificationCenterDelegate didReceive response.
 */
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { initNotifications } from '@/core/notifications/notificationService';

import { reconcileReminders, startReminderSync } from './reminderSync';

function openFromResponse(response: Notifications.NotificationResponse): void {
  // Consume it: the OS keeps the LAST response around, so without clearing, any
  // later JS reload (Fast Refresh, OTA update) would replay this tap. Seen on the
  // emulator: a Fast Refresh re-opened a task tapped minutes earlier.
  void Notifications.clearLastNotificationResponseAsync();
  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
  const { taskId } = response.notification.request.content.data as { taskId?: unknown };
  // Notification payloads are external input: validate before navigating.
  if (typeof taskId === 'string' && taskId.length > 0) {
    router.push({ pathname: '/task/[id]', params: { id: taskId } });
  }
}

// The cold-start check runs once per JS runtime, not once per mount.
let coldStartChecked = false;

/** Call once, after the task store is ready (sync needs the hydrated tasks). */
export function useReminderRouting(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    void (async () => {
      await initNotifications();
      startReminderSync();
      await reconcileReminders();
      if (coldStartChecked) return;
      coldStartChecked = true;
      const last = await Notifications.getLastNotificationResponseAsync();
      if (last && !cancelled) openFromResponse(last);
    })().catch((error: unknown) => console.warn('[reminders] startup failed', error));

    const subscription = Notifications.addNotificationResponseReceivedListener(openFromResponse);
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [ready]);
}
