/**
 * ActivityHeatmap: N weeks × 7 days of completions, one cell per day.
 *
 * Kind: (1) RN core `<View>`s. 84 plain Views is a cheap tree for Fabric. Each
 * column is a flex child, so the cell size follows the card width on any
 * screen without measuring (no onLayout pass, no layout jump).
 *
 * Encoding: sequential (one hue, light→dark = more), 4 quantized levels plus
 * "none". Because it's magnitude, a scale legend (Less … More) is required.
 * The 3 px gap between cells is the "surface gap" from the dataviz spec: the
 * card color does the separating, not a border.
 *
 * Accessibility: 84 focusable cells would make a screen reader crawl a grid one
 * day at a time. The grid is ONE element with a summary label instead; per-day
 * values are reachable via the weekly bar chart and the tap detail line.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View, type ColorValue } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { spacing, useTheme } from '@/core/theme';
import type { HeatCell } from '@/features/statistics/model/statistics';

import { chartColors } from './chartColors';

const GAP = 3;

export interface ActivityHeatmapProps {
  weeks: readonly (readonly HeatCell[])[];
  /** Row labels in grid order (follow the user's week start). */
  weekdayLabels: readonly string[];
  selectedKey: string | null;
  onSelect: (cell: HeatCell) => void;
  summary: string;
}

export function ActivityHeatmap({ weeks, weekdayLabels, selectedKey, onSelect, summary }: ActivityHeatmapProps) {
  const { colors, scheme } = useTheme();
  // Index = level: a 5-tuple indexed by 0|1|2|3|4 is fully typed (no undefined).
  const fills = [chartColors[scheme].empty, ...chartColors[scheme].ramp] as const;
  const fillFor = (level: HeatCell['level']): ColorValue => fills[level];

  return (
    <View style={styles.container}>
      <View style={styles.grid} accessible accessibilityRole="image" accessibilityLabel={summary}>
        <View style={styles.rowLabels}>
          {weekdayLabels.map((label, i) => (
            <View key={i} style={styles.labelCell}>
              {/* Every other row, like both platforms' fitness/activity charts. */}
              <AppText variant="caption" tone="secondary" style={styles.rowLabel}>
                {i % 2 === 1 ? label : ''}
              </AppText>
            </View>
          ))}
        </View>
        {weeks.map((week) => (
          <View key={week[0]?.key} style={styles.week}>
            {week.map((cell) => (
              <Cell
                key={cell.key}
                cell={cell}
                fill={fillFor(cell.level)}
                selected={cell.key === selectedKey}
                ring={colors.textPrimary}
                onSelect={onSelect}
              />
            ))}
          </View>
        ))}
      </View>

      <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <AppText variant="caption" tone="secondary">
          Less
        </AppText>
        {([0, 1, 2, 3, 4] as const).map((level) => (
          <View key={level} style={[styles.legendSwatch, { backgroundColor: fillFor(level) }]} />
        ))}
        <AppText variant="caption" tone="secondary">
          More
        </AppText>
      </View>
    </View>
  );
}

interface CellProps {
  cell: HeatCell;
  fill: ColorValue;
  selected: boolean;
  ring: ColorValue;
  onSelect: (cell: HeatCell) => void;
}

const Cell = memo(function Cell({ cell, fill, selected, ring, onSelect }: CellProps) {
  if (cell.future) return <View style={styles.cell} />;
  return (
    <Pressable
      style={[styles.cell, { backgroundColor: fill }, selected && [styles.selected, { borderColor: ring }]]}
      onPress={() => onSelect(cell)}
      hitSlop={GAP / 2}
      importantForAccessibility="no"
    />
  );
});

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  grid: { flexDirection: 'row', gap: GAP },
  rowLabels: { gap: GAP, marginRight: spacing.xs, minWidth: 12 },
  // Labels must not size the grid: each slot has zero content height and grows
  // to match a cell row; the text is absolute, so its font padding can't push.
  // (First version let label line-height make the grid taller than its cells,
  // leaving an empty band under the last row on the emulator.)
  labelCell: { flexGrow: 1, flexBasis: 0, justifyContent: 'center' },
  rowLabel: { position: 'absolute', fontSize: 11, lineHeight: 13 },
  week: { flex: 1, gap: GAP },
  cell: { aspectRatio: 1, borderRadius: 3 },
  selected: { borderWidth: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs },
  legendSwatch: { width: 12, height: 12, borderRadius: 3 },
});
