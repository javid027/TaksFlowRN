/**
 * Stack header configuration for Android.
 *
 * Kind: configuration for a native-backed component. On Android,
 * react-native-screens renders each screen in a native container with a
 * native Toolbar header, and hardware/gesture *back* pops the stack natively
 * (no BackHandler code needed for normal navigation).
 *
 * Styled as an M3 "small top app bar": start-aligned titleLarge, no elevation
 * shadow at rest, surface-colored container.
 */
import type { NativeStackNavigationOptions } from 'expo-router';

import type { ColorScheme, ThemeColors } from '@/core/theme';

export function stackScreenOptions(colors: ThemeColors, scheme: ColorScheme): NativeStackNavigationOptions {
  return {
    headerTitleAlign: 'left',
    headerShadowVisible: false,
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.textPrimary,
    headerTitleStyle: { fontSize: 22, fontWeight: '400' },
    contentStyle: { backgroundColor: colors.background },
    // react-native-screens owns the status bar per screen on Android, so the
    // icon color must be set here (expo-status-bar alone gets overridden).
    // 'dark' = dark icons, for light backgrounds.
    statusBarStyle: scheme === 'dark' ? 'light' : 'dark',
  };
}
