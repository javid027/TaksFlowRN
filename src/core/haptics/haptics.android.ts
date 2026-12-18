/**
 * Haptics — Android: `View.performHapticFeedback(HapticFeedbackConstants.*)`
 * via `performAndroidHapticsAsync`.
 *
 * Why not the iOS-style `impactAsync` here? On Android that path drives the
 * Vibrator API (a raw buzz), which Expo's docs discourage. HapticFeedbackConstants
 * are the platform's *semantic* effects (CONFIRM, REJECT, TOGGLE_ON, …), tuned
 * per device by the OEM, respect the system "touch feedback" setting, and need
 * no VIBRATE permission. Same idea as `LocalHapticFeedback.current.performHapticFeedback()` in Compose.
 */
import * as ExpoHaptics from 'expo-haptics';

import { getPreference } from '@/core/storage/preferences';

import type { Haptics } from './haptics.types';

const { AndroidHaptics } = ExpoHaptics;

const fire = (type: ExpoHaptics.AndroidHaptics) => {
  if (getPreference('haptics.enabled')) ExpoHaptics.performAndroidHapticsAsync(type).catch(() => undefined);
};

export const haptics: Haptics = {
  success: () => fire(AndroidHaptics.Confirm),
  toggle: (on) => fire(on ? AndroidHaptics.Toggle_On : AndroidHaptics.Toggle_Off),
  selection: () => fire(AndroidHaptics.Segment_Tick),
  warning: () => fire(AndroidHaptics.Reject),
};
