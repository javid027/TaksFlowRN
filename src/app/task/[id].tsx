/**
 * Task details. Dynamic route: `/task/abc` or the deep link `taskflow://task/abc`.
 *
 * The selector `s.tasks.find(…)` returns an EXISTING object reference, so
 * useSyncExternalStore sees a stable snapshot and this screen re-renders only
 * when this task (or the store) changes, not on every render.
 *
 * Actions (Edit / Duplicate / Delete) live behind one header button:
 *   iOS: "⋯" bar button → action sheet;  Android: ⋮ overflow → bottom sheet.
 * Delete asks for confirmation natively (action sheet / AlertDialog).
 */
import { useCallback, useEffect, useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/ActionSheet';
import { AppText } from '@/components/AppText/AppText';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { HeaderAction } from '@/components/HeaderAction';
import { ListRow, ListSection } from '@/components/List';
import { PriorityBadge } from '@/components/PriorityBadge/PriorityBadge';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { TaskCheckbox } from '@/components/TaskCheckbox';
import { formatDueLabel } from '@/core/date/relative';
import { confirmDestructive } from '@/core/dialogs/confirmDestructive';
import { haptics } from '@/core/haptics/haptics';
import { priorityColors, spacing, useTheme } from '@/core/theme';
import { useNow } from '@/core/time/useNow';
import { REMINDER_OPTIONS } from '@/features/tasks/form/taskFormSchema';
import { launcherSync } from '@/features/tasks/launcherSync';
import { isCompleted, isOverdue, REPEAT_LABELS, type Subtask } from '@/features/tasks/model';
import { taskActions, useTaskStore, type TaskState } from '@/features/tasks/store/taskStore';

type DetailAction = 'edit' | 'postpone' | 'duplicate' | 'delete';
const DETAIL_ACTIONS: readonly SheetAction<DetailAction>[] = [
  { key: 'edit', label: 'Edit task' },
  { key: 'postpone', label: 'Move to tomorrow' },
  { key: 'duplicate', label: 'Duplicate' },
  { key: 'delete', label: 'Delete task', destructive: true },
];

export default function TaskDetailsScreen() {
  const { id } = useLocalSearchParams<'/task/[id]'>();
  const now = useNow();
  const { colors, scheme } = useTheme();
  const [sheetVisible, setSheetVisible] = useState(false);

  // Selectors that close over a param are wrapped in useCallback so their
  // identity only changes when `id` does.
  const task = useTaskStore(useCallback((s: TaskState) => s.tasks.find((t) => t.id === id), [id]));

  // Once per opened task (keyed on id, not on every edit): becomes a recent-task launcher shortcut.
  useEffect(() => {
    const opened = useTaskStore.getState().tasks.find((t) => t.id === id);
    if (opened) launcherSync.taskOpened(opened);
  }, [id]);
  const project = useTaskStore(
    useCallback((s: TaskState) => s.projects.find((p) => p.id === task?.projectId), [task?.projectId]),
  );

  if (!task) {
    return (
      <ScreenScrollView>
        <Stack.Screen options={{ title: 'Not found' }} />
        <EmptyState icon="tasks" title="Task not found" message={`There's no task with id "${id}". It may have been deleted.`} />
      </ScreenScrollView>
    );
  }

  const onAction = async (action: DetailAction) => {
    setSheetVisible(false);
    if (action === 'edit') {
      router.push({ pathname: '/task/[id]/edit', params: { id: task.id } });
    } else if (action === 'postpone') {
      taskActions.moveToTomorrow(task.id);
    } else if (action === 'duplicate') {
      const copyId = taskActions.duplicateTask(task.id);
      // replace, not push: Back from the copy should go to the list, not the original.
      if (copyId) router.replace({ pathname: '/task/[id]', params: { id: copyId } });
    } else {
      const confirmed = await confirmDestructive({
        title: `Delete "${task.title}"?`,
        message: 'This task and its subtasks will be removed.',
        confirmLabel: 'Delete task',
      });
      if (confirmed) {
        haptics.warning();
        taskActions.deleteTask(task.id);
        router.back();
      }
    }
  };

  const done = isCompleted(task);
  const overdue = isOverdue(task, now);
  const dueLabel = task.dueAt ? formatDueLabel(task.dueAt, task.hasDueTime, now) : 'No date';

  return (
    <ScreenScrollView>
      <Stack.Screen options={{ title: '' }} />
      <HeaderAction icon="more" accessibilityLabel="Task actions" onPress={() => setSheetVisible(true)} />
      <ActionSheet
        visible={sheetVisible}
        title={task.title}
        // Completed tasks can't be postponed.
        actions={done ? DETAIL_ACTIONS.filter((a) => a.key !== 'postpone') : DETAIL_ACTIONS}
        onAction={(key) => void onAction(key)}
        onDismiss={() => setSheetVisible(false)}
      />

      <View style={styles.titleRow}>
        <TaskCheckbox checked={done} onToggle={() => taskActions.toggleComplete(task.id)} label={task.title} />
        <AppText variant="title" style={[styles.title, done && styles.strike]} tone={done ? 'secondary' : 'primary'}>
          {task.title}
        </AppText>
      </View>

      <ListSection>
        <ListRow
          title="Due"
          icon="calendar"
          trailing={
            <AppText variant="body" style={{ color: overdue && !done ? priorityColors.high[scheme] : colors.textSecondary }}>
              {overdue && !done ? `Overdue · ${dueLabel}` : dueLabel}
            </AppText>
          }
        />
        {task.repeat !== 'none' ? (
          <ListRow
            title="Repeat"
            icon="repeat"
            trailing={
              <AppText variant="body" tone="secondary">
                {REPEAT_LABELS[task.repeat]}
              </AppText>
            }
          />
        ) : null}
        {task.reminderMinutesBefore !== null ? (
          <ListRow
            title="Reminder"
            icon="bell"
            trailing={
              <AppText variant="body" tone="secondary">
                {Object.values(REMINDER_OPTIONS).find((o) => o.minutes === task.reminderMinutesBefore)?.label ?? `${task.reminderMinutesBefore} min before`}
              </AppText>
            }
          />
        ) : null}
        <ListRow title="Priority" icon="flag" trailing={<PriorityBadge priority={task.priority} />} />
        <ListRow
          title="Project"
          icon="folder"
          trailing={
            <AppText variant="body" tone="secondary">
              {project?.name ?? 'None'}
            </AppText>
          }
        />
      </ListSection>

      {task.notes ? (
        <ListSection title="Notes">
          <View style={styles.notes}>
            <AppText variant="body">{task.notes}</AppText>
          </View>
        </ListSection>
      ) : null}

      {task.subtasks.length > 0 ? (
        <ListSection title={`Subtasks · ${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length}`}>
          {task.subtasks.map((subtask) => (
            <SubtaskRow key={subtask.id} subtask={subtask} onToggle={() => taskActions.toggleSubtask(task.id, subtask.id)} />
          ))}
        </ListSection>
      ) : null}
    </ScreenScrollView>
  );
}

function SubtaskRow({ subtask, onToggle }: { subtask: Subtask; onToggle: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      android_ripple={{ color: colors.pressedOverlay }}
      style={({ pressed }) => [styles.subtask, Platform.OS === 'ios' && pressed && { backgroundColor: colors.pressedOverlay }]}
    >
      <TaskCheckbox checked={subtask.done} onToggle={onToggle} label={subtask.title} />
      <AppText variant="body" tone={subtask.done ? 'secondary' : 'primary'} style={subtask.done ? styles.strike : undefined}>
        {subtask.title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.xs },
  title: { flex: 1 },
  strike: { textDecorationLine: 'line-through' },
  notes: { padding: spacing.lg },
  subtask: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 48 },
});
