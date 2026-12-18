/**
 * Local notifications: setup and permissions (expo-notifications).
 *
 * What's native:
 *   iOS     → UNUserNotificationCenter: authorization, UNCalendar/Time triggers,
 *             the foreground presentation delegate.
 *   Android → NotificationManager + NotificationChannel; scheduled delivery via
 *             AlarmManager; POST_NOTIFICATIONS runtime permission (Android 13+).
 * Nothing here needs push (APNs/FCM): reminders are scheduled ON the device, so
 * they work offline and with no server.
 *
 * Permission UX: we never ask at launch. We ask in context, when the user turns on
 * reminders in Settings or saves a task with a reminder, so the system dialog
 * has an obvious reason. If the OS says "don't ask again", we offer the
 * system Settings page instead (Linking.openSettings).
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const REMINDER_CHANNEL_ID = 'reminders';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'blocked';

let initialized = false;

/** Idempotent. Call once at startup. */
export async function initNotifications(): Promise<void> {
  if (initialized) return;
  initialized = true;

  // How to present a notification that arrives while the app is OPEN.
  // Without a handler, foreground notifications are silently dropped.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    // Android 8+: every notification belongs to a user-visible channel
    // (Settings → Apps → TaskFlow → Notifications → "Task reminders").
    // After creation only name/description can change: importance is the user's.
    // Android 13+ also needs a channel to exist before it will show the permission prompt.
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Task reminders',
      description: 'Reminders for tasks with a due date',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

function toState(settings: Notifications.NotificationPermissionsStatus): PermissionState {
  // iOS "provisional" (quiet delivery to Notification Center) counts as allowed.
  if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'granted';
  if (settings.status === 'undetermined') return 'undetermined';
  return settings.canAskAgain ? 'denied' : 'blocked';
}

export async function getNotificationPermission(): Promise<PermissionState> {
  return toState(await Notifications.getPermissionsAsync());
}

/** Shows the system dialog only if the OS still allows asking. */
export async function requestNotificationPermission(): Promise<PermissionState> {
  const current = await Notifications.getPermissionsAsync();
  if (toState(current) !== 'undetermined' && toState(current) !== 'denied') return toState(current);
  if (!current.canAskAgain) return 'blocked';
  return toState(await Notifications.requestPermissionsAsync());
}

/**
 * Android 12+ exact alarms. Without SCHEDULE_EXACT_ALARM, Android may batch a
 * reminder and fire it minutes late to save battery. Android 14 denies it by
 * default for new installs; the user grants it on a system Settings page.
 * iOS has no equivalent: calendar triggers are always on time.
 */
export async function hasExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return Notifications.getExactAlarmPermissionsAsync().then((r) => r.granted);
}

export async function requestExactAlarmPermission(): Promise<void> {
  if (Platform.OS === 'android') await Notifications.requestExactAlarmPermissionsAsync();
}
