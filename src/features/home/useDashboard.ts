/**
 * Dashboard view-model: derives everything Home shows from the task store.
 *
 * Android analogy: a ViewModel exposing `combine(tasksFlow, clockFlow) { … }`.
 * Here the "combine" is `useMemo` keyed on its inputs: it recomputes only when
 * the task list reference or the clock changes, not on every render.
 */
import { useMemo } from 'react';

import { useNow } from '@/core/time/useNow';
import { selectDailyProgress, selectPriorityTasks, selectTodayTasks } from '@/features/tasks/model';
import { selectTasks, useTaskStore } from '@/features/tasks/store/taskStore';

export function useDashboard() {
  const now = useNow();
  const tasks = useTaskStore(selectTasks);

  const today = useMemo(() => selectTodayTasks(tasks, now), [tasks, now]);
  const priority = useMemo(() => selectPriorityTasks(tasks, now), [tasks, now]);
  const progress = useMemo(() => selectDailyProgress(tasks, now), [tasks, now]);

  return { now, today, priority, progress };
}
