/**
 * Calendar: month grid with task indicators → tasks for the selected day.
 * "+" / FAB creates a task already scheduled on the selected day.
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AddTaskAction } from '@/components/AddTaskAction';
import { AppText } from '@/components/AppText/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { spacing } from '@/core/theme';
import { MonthGrid } from '@/features/calendar/components/MonthGrid';
import { useCalendar } from '@/features/calendar/useCalendar';
import { TaskGroup } from '@/features/tasks/components/TaskGroup';

const dayTitle = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

export default function CalendarScreen() {
  const cal = useCalendar();
  // Route param carries the day as a local "YYYY-MM-DD" key.
  const addOnDay = () => router.push({ pathname: '/task/new', params: { due: cal.selectedKey } });

  return (
    // ScrollView first (iOS large-title collapse).
    <View style={styles.flex}>
      <ScreenScrollView>
        <MonthGrid
          month={cal.month}
          today={cal.today}
          selectedKey={cal.selectedKey}
          weekStartsOn={cal.weekStartsOn}
          summaries={cal.summaries}
          onSelect={cal.selectDay}
          onPrevMonth={cal.prevMonth}
          onNextMonth={cal.nextMonth}
        />

        <View style={styles.dayHeader}>
          <AppText variant="headline" accessibilityRole="header" style={styles.flex}>
            {dayTitle.format(cal.selectedDay)}
          </AppText>
          {!cal.isTodaySelected ? (
            <View>
              <Button label="Today" variant="plain" onPress={cal.goToToday} />
            </View>
          ) : null}
        </View>

        {cal.dayTasks.length > 0 ? (
          <TaskGroup title={`${cal.dayTasks.length} ${cal.dayTasks.length === 1 ? 'task' : 'tasks'}`} tasks={cal.dayTasks} now={cal.now} />
        ) : (
          <EmptyState icon="calendar" title="Nothing scheduled" message="Plan something for this day." action={{ label: 'Add task', onPress: addOnDay }} />
        )}
      </ScreenScrollView>
      <AddTaskAction onPress={addOnDay} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: -spacing.md },
});
