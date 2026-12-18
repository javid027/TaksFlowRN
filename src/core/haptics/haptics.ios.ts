/**
 * Haptics — iOS: Taptic Engine via UIFeedbackGenerator (expo-haptics).
 *   notificationAsync → UINotificationFeedbackGenerator (.success / .warning)
 *   impactAsync       → UIImpactFeedbackGenerator (.light / .medium / …)
 *   selectionAsync    → UISelectionFeedbackGenerator (the picker-wheel tick)
 * HIG: use haptics sparingly and consistently, and match the system's meaning.
 */
import * as ExpoHaptics from 'expo-haptics';

import { getPreference } from '@/core/storage/preferences';

import type { Haptics } from './haptics.types';

const enabled = () => getPreference('haptics.enabled');

// Errors are swallowed: missing haptic hardware (e.g. Simulator, iPad) must never break a tap.
const fire = (run: () => Promise<void>) => {
  if (enabled()) run().catch(() => undefined);
};

export const haptics: Haptics = {
  success: () => fire(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Success)),
  toggle: (on) => fire(() => ExpoHaptics.impactAsync(on ? ExpoHaptics.ImpactFeedbackStyle.Medium : ExpoHaptics.ImpactFeedbackStyle.Light)),
  selection: () => fire(() => ExpoHaptics.selectionAsync()),
  warning: () => fire(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Warning)),
};
