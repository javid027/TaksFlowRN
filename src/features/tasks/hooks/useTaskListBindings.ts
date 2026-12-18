/**
 * Everything a screen needs to render TaskRows: stable callbacks, project
 * names, and a function that computes a row's due label and overdue flag.
 * Shared by Home, Tasks and (Phase 7) Calendar.
 */
import { useCallback, useMemo } from 'react';
import { router } from 'expo-router';

import { formatDueLabel } from '@/core/date/relative';

import { isOverdue, type Task } from '../model';
import { selectProjects, taskActions, useTaskStore } from '../store/taskStore';

export function useTaskListBindings(now: Date) {
  const projects = useTaskStore(selectProjects);

  // Map built once per projects change: O(1) lookups per row.
  const projectNames = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  // `useCallback` with [] deps: one function identity for the screen's
  // lifetime, so memoized rows never re-render because of the callback.
  const onPress = useCallback((id: string) => {
    router.push({ pathname: '/task/[id]', params: { id } });
  }, []);

  const rowMeta = useCallback(
    (task: Task) => ({
      dueLabel: task.dueAt ? formatDueLabel(task.dueAt, task.hasDueTime, now) : null,
      overdue: isOverdue(task, now),
      projectName: task.projectId ? projectNames.get(task.projectId) : undefined,
    }),
    [now, projectNames],
  );

  // Module-level functions: already stable.
  return { onToggle: taskActions.toggleComplete, onPostpone: taskActions.moveToTomorrow, onPress, rowMeta };
}
