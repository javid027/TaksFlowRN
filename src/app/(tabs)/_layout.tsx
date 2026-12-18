/**
 * Bottom navigation: NativeTabs.
 *
 * Kind: (3) native-backed. `NativeTabs` renders, via react-native-screens:
 *   iOS     → a real UITabBarController (Liquid Glass tab bar on iOS 26,
 *             scroll-to-top on re-tap, minimize-on-scroll, sidebar on iPad)
 *   Android → a Material 3 BottomNavigationView (pill indicator, ripple,
 *             Material You colors)
 *
 * Contrast with the classic JS `<Tabs>` from React Navigation: that one draws
 * the bar with RN <View>s and only *imitates* both platforms.
 *
 * Icons: `sf` = SF Symbol (iOS), `md` = Material Symbol (Android, rendered via
 * expo-symbols). `default`/`selected` gives iOS its outline → filled swap.
 */
import { NativeTabs } from 'expo-router/native-tabs';

import { useTheme } from '@/core/theme';

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    // backBehavior="initialRoute": on Android, Back from any tab returns to
    // Home first, then exits (Material guidance). iOS has no Back here.
    // labelVisibilityMode="labeled" (Android only): M3 labels every destination,
    // not just the selected one (the platform default "auto" hides them at 4+ items).
    <NativeTabs backBehavior="initialRoute" labelVisibilityMode="labeled" tintColor={colors.accent}>
      {/* "(home)" is a group: its index.tsx resolves to "/", the app's initial URL. */}
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tasks">
        <NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
        <NativeTabs.Trigger.Label>Tasks</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="calendar">
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="statistics">
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} md="bar_chart" />
        <NativeTabs.Trigger.Label>Statistics</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
