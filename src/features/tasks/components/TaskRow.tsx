/**
 * TaskRow — shared on both platforms, with one small inline platform branch.
 *
 * Kind: (1) RN core components + split TaskCheckbox.
 *
 * When `Platform.OS` inside a file is OK vs a `.ios/.android` split:
 * here the ONLY difference is press feedback (gray highlight vs ripple), a
 * single prop. A split would duplicate ~60 lines of identical layout. Split
 * files are for when *structure* differs (Checkbox, FAB, Sheet).
 *
 * Performance contract (this renders N times in a virtualized list):
 *  - Props are primitives + one immutable `task` object + stable callbacks,
 *    so `React.memo`'s shallow compare skips rows whose task didn't change.
 *  - `dueLabel`/`overdue` are computed by the parent, so the row doesn't
 *    take `now` (which ticks every minute and would re-render every row).
 *  - Callbacks receive the id (`onToggle(id)`), so the parent can pass ONE
 *    stable `useCallback` for all rows instead of a new closure per row.
 *
 * Phase 10: swipe right = complete / undo, swipe left = move to tomorrow
 * (SwipeableRow). Each swipe is mirrored as an accessibility action, so
 * VoiceOver ("Actions" rotor) and TalkBack (actions menu) users get them too.
 * "Tomorrow" is deliberately non-destructive: a full swipe can't lose data,
 * so it needs no confirmation and no undo.
 */
import { memo } from 'react';
import { Platform, Pressable, StyleSheet, View, type AccessibilityActionEvent, type ColorValue } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { PriorityBadge } from '@/components/PriorityBadge/PriorityBadge';
import { SwipeableRow } from '@/components/SwipeableRow/SwipeableRow';
import { TaskCheckbox } from '@/components/TaskCheckbox';
import { haptics } from '@/core/haptics/haptics';
import { priorityColors, spacing, useTheme } from '@/core/theme';

import { isCompleted, type Task } from '../model/task';

export interface TaskRowProps {
  task: Task;
  dueLabel: string | null;
  overdue: boolean;
  projectName?: string;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
  onPostpone: (id: string) => void;
  /** What the row sits on (card surface or screen background); it must be opaque to swipe. */
  backgroundColor: ColorValue;
}

/** Swipe colors: the same semantic hues as priority (green = done, amber = later), light variants for white icons. */
const COMPLETE_COLOR = priorityColors.low.light;
const POSTPONE_COLOR = priorityColors.medium.light;

function TaskRowImpl({ task, dueLabel, overdue, projectName, onToggle, onPress, onPostpone, backgroundColor }: TaskRowProps) {
  const { colors, scheme } = useTheme();
  const done = isCompleted(task);
  const subtaskTotal = task.subtasks.length;
  const subtaskDone = task.subtasks.filter((s) => s.done).length;

  const meta = [dueLabel, projectName, subtaskTotal > 0 ? `${subtaskDone}/${subtaskTotal}` : null].filter(Boolean).join(' · ');

  const toggle = () => {
    if (done) haptics.toggle(false);
    else haptics.success();
    onToggle(task.id);
  };
  const postpone = () => {
    haptics.success();
    onPostpone(task.id);
  };
  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'toggle') toggle();
    else if (e.nativeEvent.actionName === 'postpone') postpone();
  };

  return (
    <SwipeableRow
      backgroundColor={backgroundColor}
      leading={{ label: done ? 'Undo' : 'Done', icon: done ? 'incomplete' : 'check', color: COMPLETE_COLOR, onTrigger: toggle }}
      trailing={done ? undefined : { label: 'Tomorrow', icon: 'postpone', color: POSTPONE_COLOR, onTrigger: postpone, dismisses: true }}
    >
      <Pressable
        onPress={() => onPress(task.id)}
        accessibilityRole="button"
        accessibilityHint="Opens task details"
        accessibilityActions={[
          { name: 'toggle', label: done ? 'Mark incomplete' : 'Complete' },
          ...(done ? [] : [{ name: 'postpone', label: 'Move to tomorrow' }]),
        ]}
        onAccessibilityAction={onAccessibilityAction}
        android_ripple={{ color: colors.pressedOverlay }}
        style={({ pressed }) => [styles.row, Platform.OS === 'ios' && pressed && { backgroundColor: colors.pressedOverlay }]}
      >
        <TaskCheckbox checked={done} onToggle={() => onToggle(task.id)} label={task.title} />
        <View style={styles.text}>
          <AppText
            variant="body"
            numberOfLines={2}
            tone={done ? 'secondary' : 'primary'}
            style={done ? styles.strike : undefined}
          >
            {task.title}
          </AppText>
          {meta ? (
            <AppText
              variant="caption"
              numberOfLines={1}
              // Overdue uses the "high" priority hue: same semantic red on both platforms.
              style={{ color: overdue && !done ? priorityColors.high[scheme] : colors.textSecondary }}
            >
              {meta}
            </AppText>
          ) : null}
        </View>
        {task.priority !== 'none' && !done ? <PriorityBadge priority={task.priority} /> : null}
      </Pressable>
    </SwipeableRow>
  );
}

export const TaskRow = memo(TaskRowImpl);

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  text: { flex: 1, gap: spacing.xxs },
  strike: { textDecorationLine: 'line-through' },
});
