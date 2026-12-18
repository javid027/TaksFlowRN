/**
 * WeeklyBarChart: completions per day for the last 7 days.
 *
 * Kind: (1) RN core `<View>`s. A bar is a rounded rectangle, which a View draws
 * natively (Fabric → UIView / android.view.View) with no SVG layer and no extra
 * dependency. SVG would only pay off for paths: lines, arcs, curves.
 *
 * Marks follow the dataviz spec: bars ≤ 24 px wide, 4 px rounded data end,
 * square at the baseline, one recessive baseline, no gridlines. One series, so
 * no legend. Only the selected bar carries a value label (selective labelling).
 * Each column is a full-height Pressable, so the hit target is bigger than the
 * mark and a zero-height day can still be selected.
 *
 * Phase 10: bars grow from the baseline on first show and morph when the data
 * changes (complete a task → today's bar rises). The height is a shared value
 * animated on the UI thread. Trade-off: animating `height` re-runs layout for
 * the column each frame; `scaleY` would be layout-free but would squash the
 * 4 px rounded ends. For 7 bars, correct shape wins.
 */
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText } from '@/components/AppText/AppText';
import { spacing, useTheme } from '@/core/theme';
import type { DayBar } from '@/features/statistics/model/statistics';

import { chartColors } from './chartColors';

const PLOT_HEIGHT = 112;
const BAR_WIDTH = 24;
const LABEL_SPACE = 22;

export interface WeeklyBarChartProps {
  bars: readonly DayBar[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

export function WeeklyBarChart({ bars, selectedKey, onSelect }: WeeklyBarChartProps) {
  const { colors, scheme } = useTheme();
  const max = Math.max(1, ...bars.map((b) => b.count));

  return (
    <View style={styles.chart}>
      <View style={styles.plot}>
        {bars.map((bar) => (
          <Column
            key={bar.key}
            bar={bar}
            max={max}
            selected={bar.key === selectedKey}
            color={chartColors[scheme].bar}
            onSelect={onSelect}
          />
        ))}
      </View>
      <View style={[styles.baseline, { backgroundColor: colors.separator }]} />
      <View style={styles.axis} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {bars.map((bar) => (
          <AppText
            key={bar.key}
            variant="caption"
            tone={bar.isToday ? 'primary' : 'secondary'}
            style={[styles.axisLabel, bar.isToday && styles.today]}
          >
            {bar.date.toLocaleDateString(undefined, { weekday: 'narrow' })}
          </AppText>
        ))}
      </View>
    </View>
  );
}

interface ColumnProps {
  bar: DayBar;
  max: number;
  selected: boolean;
  color: string;
  onSelect: (key: string) => void;
}

const Column = memo(function Column({ bar, max, selected, color, onSelect }: ColumnProps) {
  const height = bar.count === 0 ? 0 : Math.max(4, (bar.count / max) * (PLOT_HEIGHT - LABEL_SPACE));
  const day = bar.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const animatedHeight = useSharedValue(0);
  useEffect(() => {
    animatedHeight.set(withTiming(height, { duration: 450, easing: Easing.out(Easing.cubic) }));
  }, [height, animatedHeight]);
  const barStyle = useAnimatedStyle(() => ({ height: animatedHeight.get() }));

  return (
    <Pressable
      style={styles.column}
      onPress={() => onSelect(bar.key)}
      accessibilityRole="button"
      accessibilityLabel={`${bar.isToday ? 'Today, ' : ''}${day}: ${completedLabel(bar.count)}`}
      accessibilityState={{ selected }}
    >
      {selected ? (
        <AppText variant="caption" style={styles.value}>
          {bar.count}
        </AppText>
      ) : null}
      <Animated.View style={[styles.bar, { backgroundColor: color }, barStyle]} />
    </Pressable>
  );
});

export function completedLabel(count: number): string {
  return count === 1 ? '1 task completed' : `${count} tasks completed`;
}

const styles = StyleSheet.create({
  chart: { gap: 0 },
  plot: { height: PLOT_HEIGHT, flexDirection: 'row', alignItems: 'flex-end' },
  column: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: BAR_WIDTH, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  value: { fontWeight: '600', marginBottom: spacing.xs, fontVariant: ['tabular-nums'] },
  baseline: { height: StyleSheet.hairlineWidth },
  axis: { flexDirection: 'row', paddingTop: spacing.xs },
  axisLabel: { flex: 1, textAlign: 'center' },
  today: { fontWeight: '700' },
});
