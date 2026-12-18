/**
 * Settings: appearance, reminders, haptics, calendar, data export, about.
 *
 * Every control writes a typed preference (kv-store). Side effects live next
 * to the preference they serve:
 *   theme     → root layout applies Appearance.setColorScheme
 *   reminders → reminderSync reconciles OS-scheduled notifications
 *   haptics   → read at fire time by core/haptics
 */
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Linking, Platform, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { ListRow, ListSection } from '@/components/List';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { SelectField, type SelectOption } from '@/components/SelectField';
import { Switch } from '@/components/Switch';
import { haptics } from '@/core/haptics/haptics';
import { requestExactAlarmPermission } from '@/core/notifications/notificationService';
import { setPreference, usePreference, type PreferenceSchema } from '@/core/storage/preferences';
import { spacing } from '@/core/theme';
import { RuntimeInfoCard } from '@/features/home/components/RuntimeInfoCard';
import { createSampleHistory } from '@/features/statistics/dev/sampleHistory';
import { exportAndShare } from '@/features/settings/exportData';
import { useNotificationStatus } from '@/features/settings/useNotificationStatus';
import { ensureReminderPermission, reconcileReminders } from '@/features/tasks/reminderSync';
import { taskActions } from '@/features/tasks/store/taskStore';

const THEME_OPTIONS: readonly SelectOption<PreferenceSchema['appearance.theme']>[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const WEEK_OPTIONS: readonly SelectOption<'0' | '1'>[] = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
];

export default function SettingsScreen() {
  const theme = usePreference('appearance.theme');
  const remindersOn = usePreference('notifications.enabled');
  const hapticsOn = usePreference('haptics.enabled');
  const weekStartsOn = usePreference('calendar.weekStartsOn');
  const { permission, exactAlarms, refresh } = useNotificationStatus();

  const toggleReminders = async (on: boolean) => {
    setPreference('notifications.enabled', on);
    if (on) await ensureReminderPermission(); // may show the OS dialog
    await reconcileReminders(); // schedules, or cancels everything when off
    await refresh();
  };

  const onExport = async () => {
    const result = await exportAndShare();
    if (result.ok) haptics.success();
    else Alert.alert('Export failed', result.reason === 'unavailable' ? 'Sharing is not available on this device.' : (result.message ?? 'Please try again.'));
  };

  const reminderSubtitle =
    !remindersOn ? 'Off' : permission === 'granted' ? 'On' : permission === 'blocked' ? 'Blocked in system settings' : 'Permission needed';

  return (
    <ScreenScrollView>
      <ListSection title="Appearance">
        <SelectField label="Theme" icon="sun" value={theme} options={THEME_OPTIONS} onChange={(v) => setPreference('appearance.theme', v)} />
      </ListSection>

      <ListSection
        title="Notifications"
        footer="Reminders are scheduled on this device. They work offline and never leave your phone."
      >
        <ListRow
          title="Task reminders"
          subtitle={reminderSubtitle}
          icon="bell"
          // When the OS blocks us, the row itself becomes the path to fix it.
          onPress={remindersOn && permission === 'blocked' ? () => void Linking.openSettings() : undefined}
          trailing={<Switch value={remindersOn} onValueChange={(v) => void toggleReminders(v)} accessibilityLabel="Task reminders" />}
        />
        {Platform.OS === 'android' && remindersOn && permission === 'granted' && !exactAlarms ? (
          <ListRow
            title="Precise reminder timing"
            subtitle="Allow exact alarms so reminders aren't delayed"
            icon="clock"
            onPress={() => void requestExactAlarmPermission().then(refresh)}
          />
        ) : null}
      </ListSection>

      <ListSection title="Feedback">
        <ListRow
          title="Haptics"
          icon="sparkles"
          trailing={
            <Switch
              value={hapticsOn}
              accessibilityLabel="Haptics"
              onValueChange={(v) => {
                setPreference('haptics.enabled', v);
                if (v) haptics.success(); // let the user feel what they just enabled
              }}
            />
          }
        />
      </ListSection>

      <ListSection title="Calendar">
        <SelectField
          label="Week starts on"
          icon="calendar"
          value={String(weekStartsOn) as '0' | '1'}
          options={WEEK_OPTIONS}
          onChange={(v) => setPreference('calendar.weekStartsOn', v === '1' ? 1 : 0)}
        />
      </ListSection>

      <ListSection title="Data" footer="Exports every task and project as a JSON file you can save or send.">
        <ListRow title="Export data" icon="folder" onPress={() => void onExport()} accessibilityHint="Opens the share sheet" />
      </ListSection>

      <ListSection title="About">
        <ListRow
          title="Version"
          icon="info"
          trailing={
            <AppText variant="body" tone="secondary">
              {Constants.expoConfig?.version ?? '—'}
            </AppText>
          }
        />
      </ListSection>

      {__DEV__ ? (
        <>
          <View style={{ gap: spacing.md }}>
            <AppText variant="headline">About this build</AppText>
            <RuntimeInfoCard />
          </View>
          <ListSection title="Developer">
            <ListRow title="Design system" subtitle="Platform components gallery" icon="settings" onPress={() => router.push('/design-system')} />
            <ListRow title="Replay onboarding" icon="sparkles" onPress={() => setPreference('onboarding.completed', false)} />
            <ListRow
              title="Add sample history"
              subtitle="Completed tasks for the Statistics charts"
              icon="statistics"
              onPress={() => taskActions.upsertTasks(createSampleHistory(new Date()))}
            />
          </ListSection>
        </>
      ) : null}
    </ScreenScrollView>
  );
}
