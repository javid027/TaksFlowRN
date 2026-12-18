/**
 * Home dashboard. Deliberately short (minimalism rule):
 *   greeting → today's progress → quick add → Today → Priority.
 * All logic lives in useDashboard(); this file only composes.
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AddTaskAction } from '@/components/AddTaskAction';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { QuickAddField } from '@/components/QuickAddField/QuickAddField';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { DailyProgressCard } from '@/features/home/components/DailyProgressCard';
import { GreetingHeader } from '@/features/home/components/GreetingHeader';
import { useDashboard } from '@/features/home/useDashboard';
import { TaskGroup } from '@/features/tasks/components/TaskGroup';
import { taskActions } from '@/features/tasks/store/taskStore';

export default function HomeScreen() {
  const { now, today, priority, progress } = useDashboard();
  const addTask = () => router.push('/task/new');

  return (
    // ScrollView must stay the FIRST child (iOS large-title collapse).
    <View style={styles.flex}>
      <ScreenScrollView>
        <GreetingHeader now={now} />
        <DailyProgressCard progress={progress} />
        <QuickAddField onSubmit={taskActions.addQuickTask} placeholder="Add a task for today" accessibilityHint="Adds a task due today" />

        {today.length > 0 ? (
          <TaskGroup title="Today" tasks={today} now={now} />
        ) : (
          <EmptyState icon="sun" title="Nothing due today" message="Add a task above, or enjoy the free time." />
        )}

        {priority.length > 0 ? <TaskGroup title="Priority" tasks={priority} now={now} footer="High-priority tasks coming up." /> : null}
      </ScreenScrollView>
      <AddTaskAction onPress={addTask} />
    </View>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
