/**
 * One day in the month grid.
 *
 * Kind: (1) RN core components. Why a custom grid instead of a native one?
 * Neither UIDatePicker(.inline) nor the Compose DatePicker can show per-day
 * task indicators, and those are the point of this screen. So the grid is
 * ours; its *look* follows each platform via `dayAppearance.<os>.ts`.
 *
 * 42 of these render at once: `memo` + primitive props + one shared `onSelect`
 * mean changing the selection re-renders only the old and new selected cells.
 */
import { memo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { priorityColors, useTheme } from '@/core/theme';
import type { DayIndicator } from '@/features/tasks/model';

import { dayAppearance } from './dayAppearance';

export interface DayCellProps {
  dayKey: string;
  dayOfMonth: number;
  /** Full spoken date, e.g. "Thursday, December 17". */
  label: string;
  inMonth: boolean;
  isToday: boolean;
  selected: boolean;
  taskCount: number;
  indicator: DayIndicator;
  onSelect: (dayKey: string) => void;
}

function DayCellImpl({ dayKey, dayOfMonth, label, inMonth, isToday, selected, taskCount, indicator, onSelect }: DayCellProps) {
  const { colors, scheme, typography } = useTheme();
  const look = dayAppearance({ selected, isToday, inMonth, colors });

  const dotColor =
    indicator === 'overdue' || indicator === 'high'
      ? priorityColors.high[scheme]
      : indicator === 'done'
        ? colors.textSecondary
        : colors.accent;

  const spoken = [label, isToday ? 'today' : null, taskCount > 0 ? `${taskCount} ${taskCount === 1 ? 'task' : 'tasks'}` : 'no tasks']
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={() => onSelect(dayKey)}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ selected }}
      android_ripple={{ color: colors.pressedOverlay, borderless: true, radius: 22 }}
      style={({ pressed }) => [styles.cell, Platform.OS === 'ios' && pressed && !selected && styles.pressed]}
    >
      <View style={[styles.circle, look.circle]}>
        <AppText variant="callout" style={[typography.callout, look.text]}>
          {dayOfMonth}
        </AppText>
      </View>
      {/* Indicator dot: color carries meaning, but the count is also in the a11y label. */}
      <View style={[styles.dot, { backgroundColor: indicator === 'none' ? 'transparent' : dotColor }]} />
    </Pressable>
  );
}

export const DayCell = memo(DayCellImpl);

const styles = StyleSheet.create({
  cell: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 3 },
  // backgroundColor + borderWidth are ALWAYS present (transparent / 0) so a
  // selection change only updates values. Adding a backgroundColor key on a
  // re-render dropped the borderRadius on Android (Fabric), turning the selected
  // day into a square. Seen on the emulator.
  circle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  pressed: { opacity: 0.5 },
});
