/**
 * Root layout: the app shell.
 *
 * Route tree (file system → navigators):
 *
 *   Root <Stack>
 *   ├─ onboarding                 only while NOT onboarded
 *   └─ (when onboarded)
 *      ├─ (tabs)                  <NativeTabs>, each tab has its own <Stack>
 *      ├─ task/[id]               pushed over the tabs (detail)
 *      ├─ task/[id]/edit          modal: edit form
 *      ├─ task/new                modal: page sheet (iOS) / full-screen dialog (Android)
 *      ├─ projects                pushed over the tabs
 *      └─ design-system           dev gallery
 *
 * `Stack.Protected` removes routes from the navigator when `guard` is false.
 * When onboarding completes, the flag flips, the onboarding route disappears,
 * and the router moves to the first available route, (tabs). Back can never
 * return to onboarding, because that route no longer exists. Deep links into
 * protected routes are redirected the same way.
 *
 * What is native here:
 *  - <Stack>      → react-native-screens: UINavigationController (iOS) / native
 *                   screen containers + Toolbar (Android).
 *  - <StatusBar>  → expo-status-bar. Android is edge-to-edge (targetSdk 36).
 *  - ThemeProvider is pure JS (React Context) used by navigation's own views.
 */
import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { EmptyState } from '@/components/EmptyState/EmptyState';
import { modalScreenOptions } from '@/core/navigation/modalScreenOptions';
import { stackScreenOptions } from '@/core/navigation/stackScreenOptions';
import { getPreference, usePreference } from '@/core/storage/preferences';
import { useTheme } from '@/core/theme';
import { applyThemePreference } from '@/core/theme/themePreference';
import { hydrateTaskStore, selectStatus, useTaskStore } from '@/features/tasks/store/taskStore';
import { launcherSync } from '@/features/tasks/launcherSync';
import { useReminderRouting } from '@/features/tasks/useReminderRouting';

// Runs once when this module is first imported, BEFORE the first render.
// The kv-store read is synchronous (JSI), so a saved "Dark" override is in place
// before any pixel is drawn: no light-then-dark flash at launch.
applyThemePreference(getPreference('appearance.theme'));

export default function RootLayout() {
  const theme = useTheme();
  const onboarded = usePreference('onboarding.completed');
  const status = useTaskStore(selectStatus);
  const themePreference = usePreference('appearance.theme');

  // Later changes from Settings.
  useEffect(() => applyThemePreference(themePreference), [themePreference]);

  // Reminders: channel + handler, sync with the store, open tasks from taps.
  useReminderRouting(status === 'ready');

  // Launcher shortcuts + home-screen widget (Android Kotlin module; iOS in Phase 12).
  useEffect(() => {
    if (status === 'ready') launcherSync.start();
  }, [status]);

  // Startup: migrate the schema and load tasks once. Typically a few ms;
  // until then we render the plain themed background (no spinner flash).
  useEffect(() => {
    void hydrateTaskStore();
  }, []);

  if (status !== 'ready') {
    return (
      <View style={[styles.fill, { backgroundColor: theme.colors.background }]}>
        {status === 'error' ? (
          <View style={styles.center}>
            <EmptyState
              icon="info"
              title="Couldn't open your tasks"
              message={useTaskStore.getState().error ?? 'The database failed to open.'}
              action={{ label: 'Try again', onPress: () => void hydrateTaskStore() }}
            />
          </View>
        ) : null}
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    // Gesture Handler needs one root view: it is where native recognizers attach
    // and arbitrate between gestures (swipe rows vs scroll vs native back swipe).
    <GestureHandlerRootView style={styles.fill}>
      <ThemeProvider value={theme.scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={stackScreenOptions(theme.colors, theme.scheme)}>
          <Stack.Protected guard={!onboarded}>
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          </Stack.Protected>

          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="task/[id]" options={{ title: 'Task', headerLargeTitleEnabled: false }} />
            <Stack.Screen name="task/[id]/edit" options={{ ...modalScreenOptions, title: 'Edit Task' }} />
            <Stack.Screen name="task/new" options={{ ...modalScreenOptions, title: 'New Task' }} />
            <Stack.Screen name="projects" options={{ title: 'Projects' }} />
            <Stack.Screen name="design-system" options={{ title: 'Design System' }} />
          </Stack.Protected>
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
});
