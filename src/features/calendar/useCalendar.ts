/**
 * Calendar view-model.
 *
 * State ownership:
 *  - visible month, selected day → UI state (useState): per-screen, not persisted
 *  - tasks                       → app state (store)
 *  - per-day summaries, day list → derived (useMemo)
 *  - week start                  → user preference (kv-store)
 *
 * `today` is memoized on the DAY, not the minute: useNow() ticks every minute,
 * but the 42-cell grid only needs rebuilding when the date actually changes.
 */
import { useCallback, useMemo, useState } from 'react';

import { addMonths, dayKey, parseDayKey, startOfDay, startOfMonth } from '@/core/date/days';
import { haptics } from '@/core/haptics/haptics';
import { usePreference } from '@/core/storage/preferences';
import { useNow } from '@/core/time/useNow';
import { selectTasksOnDay, summarizeByDay } from '@/features/tasks/model';
import { selectTasks, useTaskStore } from '@/features/tasks/store/taskStore';

export function useCalendar() {
  const now = useNow();
  const todayKey = dayKey(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on the day, not the minute
  const today = useMemo(() => startOfDay(now), [todayKey]);

  const tasks = useTaskStore(selectTasks);
  const weekStartsOn = usePreference('calendar.weekStartsOn');

  const [month, setMonth] = useState(() => startOfMonth(now));
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const selectedDay = useMemo(() => parseDayKey(selectedKey) ?? today, [selectedKey, today]);

  const summaries = useMemo(() => summarizeByDay(tasks, now), [tasks, now]);
  const dayTasks = useMemo(() => selectTasksOnDay(tasks, selectedDay), [tasks, selectedDay]);

  // Stable identity: passed to 42 memoized DayCells.
  const selectDay = useCallback((key: string) => {
    haptics.selection();
    setSelectedKey(key);
    const day = parseDayKey(key);
    // Tapping a grayed day from the adjacent month moves to that month, like both native calendars.
    if (day) setMonth((current) => (day.getMonth() === current.getMonth() ? current : startOfMonth(day)));
  }, []);

  const prevMonth = useCallback(() => setMonth((m) => addMonths(m, -1)), []);
  const nextMonth = useCallback(() => setMonth((m) => addMonths(m, 1)), []);
  const goToToday = useCallback(() => {
    setMonth(startOfMonth(today));
    setSelectedKey(dayKey(today));
  }, [today]);

  return {
    now,
    today,
    month,
    selectedKey,
    selectedDay,
    isTodaySelected: selectedKey === todayKey,
    weekStartsOn,
    summaries,
    dayTasks,
    selectDay,
    prevMonth,
    nextMonth,
    goToToday,
  };
}
