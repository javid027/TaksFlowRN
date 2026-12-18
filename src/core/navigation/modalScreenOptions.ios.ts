/**
 * Modal presentation on iOS: a page sheet (`UIModalPresentationStyle.pageSheet`).
 * The previous screen shrinks behind it, swipe-down dismisses, and the sheet
 * has its own navigation bar for Cancel / Done. This is how Reminders and
 * Calendar present "New Reminder" and "New Event".
 */
import type { NativeStackNavigationOptions } from 'expo-router';

export const modalScreenOptions: NativeStackNavigationOptions = {
  presentation: 'modal',
  headerLargeTitleEnabled: false,
};
