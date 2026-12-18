/**
 * Light / Dark / System override.
 *
 * `Appearance.setColorScheme()` is a React Native core API that overrides the
 * scheme at the NATIVE level, not just in JS:
 *   iOS:     sets `overrideUserInterfaceStyle` on the app's windows, so UIKit
 *            semantic colors (PlatformColor), SwiftUI hosts and system sheets flip
 *   Android: calls `AppCompatDelegate.setDefaultNightMode(...)`, so resource
 *            qualifiers, dynamic Material colors and Compose hosts flip
 * `useColorScheme()` then reports the override, so `useTheme()` and every
 * screen follow with no extra code. 'auto' removes the override
 * ('unspecified' is deprecated as of RN 0.88).
 *
 * Android analogy: `AppCompatDelegate.setDefaultNightMode(MODE_NIGHT_YES/NO/FOLLOW_SYSTEM)`.
 * Flutter analogy: `MaterialApp(themeMode: ThemeMode.light/dark/system)`.
 */
import { Appearance } from 'react-native';

import type { PreferenceSchema } from '@/core/storage/preferences';

export function applyThemePreference(theme: PreferenceSchema['appearance.theme']): void {
  Appearance.setColorScheme(theme === 'system' ? 'auto' : theme);
}
