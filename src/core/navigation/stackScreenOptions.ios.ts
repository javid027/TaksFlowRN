/**
 * Stack header configuration for iOS.
 *
 * Kind: configuration for a native-backed component. Expo Router's `<Stack>`
 * is built on react-native-screens, which renders a real
 * UINavigationController + UINavigationBar. Large titles, the collapse on
 * scroll, the back-swipe gesture and the push animation are all UIKit's own.
 * No JS animation runs here.
 */
import type { NativeStackNavigationOptions } from 'expo-router';

import type { ColorScheme, ThemeColors } from '@/core/theme';

export function stackScreenOptions(colors: ThemeColors, _scheme: ColorScheme): NativeStackNavigationOptions {
  return {
    headerLargeTitleEnabled: true,
    headerLargeTitleShadowVisible: false,
    headerShadowVisible: false,
    headerTintColor: colors.accent,
    contentStyle: { backgroundColor: colors.background },
  };
}
