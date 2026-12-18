/**
 * All Tasks: every task grouped Overdue / Today / Upcoming / No date / Completed.
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AddTaskAction } from '@/components/AddTaskAction';
import { ListRow, ListSection } from '@/components/List';
import { spacing } from '@/core/theme';
import { useNow } from '@/core/time/useNow';
import { TaskSectionList } from '@/features/tasks/components/TaskSectionList';
import { selectTasks, useTaskStore } from '@/features/tasks/store/taskStore';

export default function TasksScreen() {
  const now = useNow();
  const tasks = useTaskStore(selectTasks);

  return (
    // The list must be the FIRST child (iOS large-title collapse).
    <View style={styles.flex}>
      <TaskSectionList
        tasks={tasks}
        now={now}
        header={
          <View style={styles.header}>
            <ListSection>
              <ListRow title="Projects and categories" icon="folder" onPress={() => router.push('/projects')} />
            </ListSection>
          </View>
        }
      />
      <AddTaskAction onPress={() => router.push('/task/new')} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
});
