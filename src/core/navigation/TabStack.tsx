/**
 * TabStack: the native stack that lives inside each tab.
 *
 * Why every tab gets its own stack: each tab owns its header (large title
 * on iOS, top app bar on Android) and its own back history. Switching tabs keeps
 * each tab's history, just like UITabBarController holding UINavigationControllers
 * or Compose Navigation with one NavHost per bottom-nav destination.
 *
 * Five tab `_layout.tsx` files would otherwise repeat the same 10 lines, so
 * the shared part lives here and each layout only names its title.
 */
import { Stack } from 'expo-router';

import { useTheme } from '@/core/theme';

import { stackScreenOptions } from './stackScreenOptions';

export function TabStack({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <Stack screenOptions={stackScreenOptions(theme.colors, theme.scheme)}>
      <Stack.Screen name="index" options={{ title }} />
    </Stack>
  );
}
