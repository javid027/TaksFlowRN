/**
 * Month header + weekday labels + 6×7 day grid.
 *
 * Accessibility: the grid is a list of buttons with full spoken dates and
 * task counts ("Thursday, December 17, today, 3 tasks"); weekday headers are
 * hidden from screen readers because every cell already says its weekday.
 */
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Card } from '@/components/Card/Card';
import { IconButton } from '@/components/IconButton/IconButton';
import { spacing } from '@/core/theme';
import type { DaySummary } from '@/features/tasks/model';

import { buildMonthGrid, formatMonthTitle, weekdayLabels, type WeekStart } from '../model/monthGrid';
import { DayCell } from './DayCell';

export interface MonthGridProps {
  month: Date;
  today: Date;
  selectedKey: string;
  weekStartsOn: WeekStart;
  summaries: Map<string, DaySummary>;
  onSelect: (dayKey: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const spokenDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

export function MonthGrid({ month, today, selectedKey, weekStartsOn, summaries, onSelect, onPrevMonth, onNextMonth }: MonthGridProps) {
  const cells = useMemo(() => buildMonthGrid(month, today, weekStartsOn), [month, today, weekStartsOn]);
  const weekdays = useMemo(() => weekdayLabels(weekStartsOn), [weekStartsOn]);
  const rows = useMemo(() => Array.from({ length: 6 }, (_, r) => cells.slice(r * 7, r * 7 + 7)), [cells]);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="headline" accessibilityRole="header" style={styles.title}>
          {formatMonthTitle(month)}
        </AppText>
        <IconButton icon="chevronBack" accessibilityLabel="Previous month" onPress={onPrevMonth} />
        <IconButton icon="chevronForward" accessibilityLabel="Next month" onPress={onNextMonth} />
      </View>

      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {weekdays.map((w) => (
          <AppText key={w.long} variant="caption" tone="secondary" style={styles.weekday}>
            {w.short}
          </AppText>
        ))}
      </View>

      {rows.map((week) => (
        <View key={week[0]?.key} style={styles.row}>
          {week.map((cell) => {
            const summary = summaries.get(cell.key);
            return (
              <DayCell
                key={cell.key}
                dayKey={cell.key}
                dayOfMonth={cell.date.getDate()}
                label={spokenDate.format(cell.date)}
                inMonth={cell.inMonth}
                isToday={cell.isToday}
                selected={cell.key === selectedKey}
                taskCount={summary?.total ?? 0}
                indicator={summary?.indicator ?? 'none'}
                onSelect={onSelect}
              />
            );
          })}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: spacing.sm, gap: 0 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.sm, marginBottom: spacing.xs },
  title: { flex: 1 },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: spacing.xs },
});
