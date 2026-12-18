/**
 * Statistics. Composition only; every number comes from useStatistics().
 *
 * Order = questions a user asks, most frequent first:
 *   "How am I doing?"    → completion rate + streak (figures, not charts)
 *   "This week?"         → 7-day bar chart with a vs-previous-week delta
 *   "Am I consistent?"   → 20-week activity heatmap
 *   "What's left?"       → completed / pending / overdue counts
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Card } from '@/components/Card/Card';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { spacing } from '@/core/theme';
import { ActivityHeatmap } from '@/features/statistics/components/ActivityHeatmap';
import { StatTile } from '@/features/statistics/components/StatTile';
import { WeeklyBarChart, completedLabel } from '@/features/statistics/components/WeeklyBarChart';
import { useStatistics } from '@/features/statistics/useStatistics';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function StatisticsScreen() {
  const s = useStatistics();

  if (!s.hasHistory) {
    return (
      <ScreenScrollView>
        <EmptyState icon="statistics" title="No stats yet" message="Complete a task and your progress, streaks and activity will show up here." />
      </ScreenScrollView>
    );
  }

  const ratePercent = s.rate.ratio === null ? null : Math.round(s.rate.ratio * 100);
  const selected = s.week.find((b) => b.key === s.selectedBar);
  const { delta } = s.comparison;

  return (
    <ScreenScrollView>
      <View style={styles.row}>
        <StatTile
          label="Completion rate"
          value={ratePercent === null ? '—' : `${ratePercent}%`}
          detail={s.rate.due === 0 ? 'Nothing due in 7 days' : `${s.rate.done} of ${s.rate.due} due · 7 days`}
        >
          {ratePercent === null ? null : (
            // The tile already reads "Completion rate, 86%"; hide the meter so TalkBack doesn't say it twice.
            <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <ProgressBar value={s.rate.ratio ?? 0} accessibilityLabel={`Completion rate ${ratePercent}%`} />
            </View>
          )}
        </StatTile>
        <StatTile
          label="Current streak"
          value={plural(s.streak.current, 'day')}
          detail={`Best ${plural(s.streak.best, 'day')}`}
        />
      </View>

      <Card>
        <View style={styles.header}>
          <AppText variant="headline">Last 7 days</AppText>
          <AppText variant="callout" tone="secondary" style={styles.number}>
            {plural(s.comparison.thisWeek, 'task')}
          </AppText>
        </View>
        {delta === null ? null : (
          <AppText variant="caption" tone="secondary">
            {delta === 0
              ? 'Same as the previous 7 days'
              : `${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)} ${delta > 0 ? 'more' : 'fewer'} than the previous 7 days`}
          </AppText>
        )}
        <WeeklyBarChart bars={s.week} selectedKey={s.selectedBar} onSelect={s.selectBar} />
        {selected ? (
          <AppText variant="caption" tone="secondary" accessibilityLiveRegion="polite">
            {selected.isToday ? 'Today' : selected.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
            {' · '}
            {completedLabel(selected.count)}
          </AppText>
        ) : null}
      </Card>

      <Card>
        <AppText variant="headline">Activity</AppText>
        <AppText variant="caption" tone="secondary" accessibilityLiveRegion="polite">
          {s.selectedCell
            ? `${s.selectedCell.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} · ${completedLabel(s.selectedCell.count)}`
            : `Tasks completed per day, last ${s.heatmap.length} weeks. Tap a day for details.`}
        </AppText>
        <ActivityHeatmap
          weeks={s.heatmap}
          weekdayLabels={s.rowLabels}
          selectedKey={s.selectedCell?.key ?? null}
          onSelect={s.selectCell}
          summary={s.heatmapSummary}
        />
      </Card>

      <View style={styles.row}>
        <StatTile label="Completed" value={String(s.counts.completed)} />
        <StatTile label="Pending" value={String(s.counts.pending)} />
        <StatTile label="Overdue" value={String(s.counts.overdue)} />
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  number: { fontVariant: ['tabular-nums'] },
});
