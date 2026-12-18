/**
 * Statistics view-model.
 *
 * State ownership (same split as the calendar):
 *  - tasks → app state (store) · week start → preference (kv-store)
 *  - every number on the screen → derived with useMemo from (tasks, day)
 *  - selected bar / heatmap cell → UI state (useState), not persisted
 *
 * The derivation is keyed on the DAY, not useNow()'s minute tick: none of these
 * numbers changes within a day unless the tasks do. One exception, overdue,
 * is minute-sensitive, so totals() alone takes `now`.
 */
import { useCallback, useMemo, useState } from 'react';

import { dayKey, startOfDay } from '@/core/date/days';
import { haptics } from '@/core/haptics/haptics';
import { usePreference } from '@/core/storage/preferences';
import { useNow } from '@/core/time/useNow';
import { weekdayLabels } from '@/features/calendar/model/monthGrid';
import { selectTasks, useTaskStore } from '@/features/tasks/store/taskStore';

import {
  activityHeatmap,
  compareWeeks,
  completionRate7d,
  completionsByDay,
  lastSevenDays,
  streaks,
  totals,
  type HeatCell,
} from './model/statistics';

export function useStatistics() {
  const now = useNow();
  const todayKey = dayKey(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on the day, not the minute
  const today = useMemo(() => startOfDay(now), [todayKey]);
  const tasks = useTaskStore(selectTasks);
  const weekStartsOn = usePreference('calendar.weekStartsOn');

  const byDay = useMemo(() => completionsByDay(tasks), [tasks]);
  const counts = useMemo(() => totals(tasks, now), [tasks, now]);
  // Rate covers "due up to now", so it moves through the day too.
  const rate = useMemo(() => completionRate7d(tasks, now), [tasks, now]);
  const week = useMemo(() => lastSevenDays(byDay, today), [byDay, today]);
  const comparison = useMemo(() => compareWeeks(byDay, today), [byDay, today]);
  const streak = useMemo(() => streaks(byDay, today), [byDay, today]);
  const heatmap = useMemo(() => activityHeatmap(byDay, today, weekStartsOn), [byDay, today, weekStartsOn]);
  const rowLabels = useMemo(() => weekdayLabels(weekStartsOn).map((d) => d.short), [weekStartsOn]);

  const [selectedBar, setSelectedBar] = useState(todayKey);
  const [selectedCell, setSelectedCell] = useState<HeatCell | null>(null);

  const selectBar = useCallback((key: string) => {
    haptics.selection();
    setSelectedBar(key);
  }, []);
  const selectCell = useCallback((cell: HeatCell) => {
    haptics.selection();
    setSelectedCell(cell);
  }, []);

  const heatmapSummary = useMemo(() => {
    const cells = heatmap.flat().filter((c) => !c.future);
    const active = cells.filter((c) => c.count > 0);
    const busiest = active.reduce<HeatCell | null>((best, c) => (best && best.count >= c.count ? best : c), null);
    const total = active.reduce((sum, c) => sum + c.count, 0);
    const base = `Last ${heatmap.length} weeks: ${total} tasks completed on ${active.length} of ${cells.length} days.`;
    return busiest
      ? `${base} Busiest day ${busiest.date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })} with ${busiest.count}.`
      : base;
  }, [heatmap]);

  return {
    hasHistory: byDay.size > 0,
    counts,
    rate,
    week,
    comparison,
    streak,
    heatmap,
    heatmapSummary,
    rowLabels,
    // A bar from a previous day falls back to today when the day rolls over.
    selectedBar: week.some((b) => b.key === selectedBar) ? selectedBar : todayKey,
    selectBar,
    selectedCell,
    selectCell,
  };
}
