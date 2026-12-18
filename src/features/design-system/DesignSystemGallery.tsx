/**
 * Design-system gallery: every platform component in one scrollable screen,
 * wired to local state so you can exercise them on a device.
 *
 * Only UI state lives here (useState). No store, no persistence. That is
 * deliberate: these values are throwaway, which is exactly the "UI state"
 * category from the Phase 1 architecture table.
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/ActionSheet';
import { AppText } from '@/components/AppText/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card/Card';
import { DateField } from '@/components/DateField';
import { ListRow, ListSection } from '@/components/List';
import { PriorityBadge } from '@/components/PriorityBadge/PriorityBadge';
import { Switch } from '@/components/Switch';
import { formatDay, formatTime } from '@/core/date/calendarDay';
import { spacing } from '@/core/theme';

type TaskAction = 'edit' | 'duplicate' | 'delete';

const TASK_ACTIONS: readonly SheetAction<TaskAction>[] = [
  { key: 'edit', label: 'Edit task' },
  { key: 'duplicate', label: 'Duplicate' },
  { key: 'delete', label: 'Delete task', destructive: true },
];

function tomorrowAtNine(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

export function DesignSystemGallery() {
  const [notifications, setNotifications] = useState(true);
  const [haptics, setHaptics] = useState(false);
  const [due, setDue] = useState(tomorrowAtNine);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [lastAction, setLastAction] = useState<string>('None yet');

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <ListSection title="Buttons">
        <View style={styles.buttons}>
          <Button label="New task" icon="add" onPress={() => setSheetVisible(true)} />
          <Button label="Secondary" variant="secondary" onPress={() => undefined} />
          <Button label="Plain" variant="plain" onPress={() => undefined} />
          <Button label="Disabled" disabled onPress={() => undefined} />
        </View>
      </ListSection>

      <ListSection title="Preferences" footer="Switches: UISwitch on iOS, Compose M3 Switch on Android.">
        <ListRow
          title="Notifications"
          icon="info"
          trailing={<Switch value={notifications} onValueChange={setNotifications} accessibilityLabel="Notifications" />}
        />
        <ListRow
          title="Haptics"
          icon="settings"
          trailing={<Switch value={haptics} onValueChange={setHaptics} accessibilityLabel="Haptics" />}
        />
      </ListSection>

      <ListSection title="Scheduling" footer={`Due ${formatDay(due)} at ${formatTime(due)}`}>
        <ListRow
          title="Due date"
          icon="calendar"
          trailing={<DateField mode="date" value={due} onChange={setDue} minimumDate={new Date()} accessibilityLabel="Due date" />}
        />
        <ListRow
          title="Due time"
          icon="tasks"
          trailing={<DateField mode="time" value={due} onChange={setDue} accessibilityLabel="Due time" />}
        />
      </ListSection>

      <ListSection title="Actions">
        <ListRow
          title="Task options"
          subtitle={`Last action: ${lastAction}`}
          icon="tasks"
          onPress={() => setSheetVisible(true)}
          accessibilityHint="Shows task actions"
        />
      </ListSection>

      <Card>
        <AppText variant="headline">Priority semantics</AppText>
        <View style={styles.badges}>
          <PriorityBadge priority="high" />
          <PriorityBadge priority="medium" />
          <PriorityBadge priority="low" />
          <PriorityBadge priority="none" />
        </View>
      </Card>

      <ActionSheet
        visible={sheetVisible}
        title="Buy groceries"
        actions={TASK_ACTIONS}
        onAction={(key) => {
          setSheetVisible(false);
          setLastAction(TASK_ACTIONS.find((a) => a.key === key)?.label ?? key);
        }}
        onDismiss={() => setSheetVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  buttons: { padding: spacing.lg, gap: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
});
