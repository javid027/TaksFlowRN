/**
 * New task (modal). Optional `?due=YYYY-MM-DD` (from Calendar) pre-schedules it.
 * Route params are strings (they come from URLs and deep links), so they're
 * parsed and validated here, at the boundary, not trusted.
 */
import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { parseDayKey } from '@/core/date/days';
import { TaskForm } from '@/features/tasks/form/TaskForm';
import { taskActions } from '@/features/tasks/store/taskStore';

export default function NewTaskScreen() {
  const { due } = useLocalSearchParams<{ due?: string }>();
  const initialDueDay = useMemo(() => (typeof due === 'string' ? (parseDayKey(due) ?? undefined) : undefined), [due]);
  return <TaskForm initialDueDay={initialDueDay} onSubmit={(input) => taskActions.createTask(input)} />;
}
