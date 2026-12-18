/**
 * iOS palette — UIKit semantic system colors.
 *
 * Kind: platform-specific RN implementation (Metro picks this file on iOS).
 * `Color.ios.*` from expo-router is a typed wrapper over React Native's core
 * `PlatformColor('systemGroupedBackground')`. The color object crosses to
 * native as a *name*; UIKit resolves it on the UI thread, so it automatically
 * follows Light/Dark, Increased Contrast and elevated (sheet) backgrounds.
 *
 * Android analogy: `?attr/colorSurface` resolved by the theme, not a hex.
 * Flutter difference: Flutter paints every pixel itself, so `CupertinoColors`
 * are hard-coded RGB values that only *imitate* UIKit; here we use the real ones.
 */
import { Color } from 'expo-router';

import type { ColorScheme, ThemeColors } from './types';

export function createPalette(scheme: ColorScheme): ThemeColors {
  const dark = scheme === 'dark';
  return {
    background: Color.ios.systemGroupedBackground,
    surface: Color.ios.secondarySystemGroupedBackground,
    textPrimary: Color.ios.label,
    textSecondary: Color.ios.secondaryLabel,
    separator: Color.ios.separator,
    accent: Color.ios.systemIndigo,
    onAccent: '#FFFFFF',
    // iOS "tinted" buttons are the tint color at low opacity. PlatformColor
    // cannot be alpha-blended in JS, so this one is a static per-scheme value.
    accentContainer: dark ? 'rgba(94, 92, 230, 0.26)' : 'rgba(88, 86, 214, 0.14)',
    onAccentContainer: Color.ios.systemIndigo,
    pressedOverlay: Color.ios.systemFill,
  };
}
