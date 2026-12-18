/**
 * useTheme — the single entry point UI code uses to read the theme.
 *
 * Kind: plain React hook (JS). `useColorScheme()` is a React Native core API
 * that subscribes to the native `Appearance` module: UIKit's
 * `traitCollectionDidChange` on iOS, `onConfigurationChanged` (uiMode) on Android.
 * When the user flips Dark Mode, native emits an event, this hook's state
 * changes, and every component using it re-renders.
 *
 * Why a hook and not a React Context provider? The only input is the system
 * scheme, which RN already exposes as a hook, so a Provider would add nothing.
 * When Settings gets a "Light / Dark / System" override (later phase) we will
 * call `Appearance.setColorScheme()`, which overrides the scheme at the native
 * level (UIWindow.overrideUserInterfaceStyle / AppCompatDelegate night mode),
 * and this hook keeps working unchanged.
 *
 * Android analogy: `isSystemInDarkTheme()` + `MaterialTheme(colorScheme = ...)`.
 * Flutter analogy: `MediaQuery.platformBrightnessOf(context)` + `Theme.of(context)`.
 */
import { useMemo } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { createPalette } from './palette';
import { typography } from './typography';
import type { Theme } from './types';

export function useTheme(): Theme {
  const system = useColorScheme();
  const scheme = system === 'dark' ? 'dark' : 'light';

  // useMemo: the palette object must keep the same identity between renders
  // unless the scheme changes. Otherwise every consumer passing `theme.colors`
  // to a React.memo child would defeat the memoization.
  return useMemo<Theme>(
    () => ({
      scheme,
      colors: createPalette(scheme),
      typography,
      cardRadius: Platform.OS === 'ios' ? 12 : 16,
    }),
    [scheme],
  );
}
