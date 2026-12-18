/**
 * Android palette — Material 3 color roles, with Material You dynamic color.
 *
 * Kind: platform-specific RN implementation (Metro picks this file on Android).
 *
 * `Color.android.dynamic.primary` calls expo-router's Kotlin module, which asks
 * the platform for the wallpaper-derived Material 3 role (Android 12 / API 31+),
 * and returns a `PlatformColor` reference. That is the same source Compose's
 * `dynamicLightColorScheme(context)` reads.
 *
 * Important: the native module reads `Appearance.getColorScheme()` *at call
 * time*. A dynamic color is therefore a snapshot for one scheme, which is why
 * `useTheme()` rebuilds the palette whenever `useColorScheme()` changes.
 *
 * Below API 31 there is no dynamic color, so we fall back to a static scheme
 * generated from the TaskFlow brand seed (like `lightColorScheme(...)` in Compose).
 */
import { Platform } from 'react-native';
import { Color } from 'expo-router';

import type { ColorScheme, ThemeColors } from './types';

const DYNAMIC_COLOR_MIN_API = 31;

const staticLight: ThemeColors = {
  background: '#FBF8FF',
  surface: '#EFEDF8',
  textPrimary: '#1B1B21',
  textSecondary: '#46464F',
  separator: '#C7C5D0',
  accent: '#4F46E5',
  onAccent: '#FFFFFF',
  accentContainer: '#E1E0FF',
  onAccentContainer: '#2A2785',
  pressedOverlay: 'rgba(27, 27, 33, 0.12)',
};

const staticDark: ThemeColors = {
  background: '#131318',
  surface: '#1F1F25',
  textPrimary: '#E4E1E9',
  textSecondary: '#C7C5D0',
  separator: '#46464F',
  accent: '#C0C1FF',
  onAccent: '#1E1C80',
  accentContainer: '#3A3897',
  onAccentContainer: '#E1E0FF',
  pressedOverlay: 'rgba(228, 225, 233, 0.12)',
};

export function supportsDynamicColor(): boolean {
  return typeof Platform.Version === 'number' && Platform.Version >= DYNAMIC_COLOR_MIN_API;
}

export function createPalette(scheme: ColorScheme): ThemeColors {
  if (!supportsDynamicColor()) {
    return scheme === 'dark' ? staticDark : staticLight;
  }
  const d = Color.android.dynamic;
  return {
    background: d.surface,
    surface: d.surfaceContainer,
    textPrimary: d.onSurface,
    textSecondary: d.onSurfaceVariant,
    separator: d.outlineVariant,
    accent: d.primary,
    onAccent: d.onPrimary,
    accentContainer: d.secondaryContainer,
    onAccentContainer: d.onSecondaryContainer,
    // M3 pressed state layer = onSurface @ 12%. Ripple needs a concrete color.
    pressedOverlay: scheme === 'dark' ? staticDark.pressedOverlay : staticLight.pressedOverlay,
  };
}
