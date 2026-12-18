/**
 * Edit task (modal): `/task/<id>/edit`. Same form as "new", pre-filled.
 */
import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { EmptyState } from '@/components/EmptyState/EmptyState';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { TaskForm } from '@/features/tasks/form/TaskForm';
import { taskActions, useTaskStore, type TaskState } from '@/features/tasks/store/taskStore';

export default function EditTaskScreen() {
  const { id } = useLocalSearchParams<'/task/[id]/edit'>();
  const task = useTaskStore(useCallback((s: TaskState) => s.tasks.find((t) => t.id === id), [id]));

  if (!task) {
    return (
      <ScreenScrollView>
        <EmptyState icon="tasks" title="Task not found" message="It may have been deleted." />
      </ScreenScrollView>
    );
  }
  return <TaskForm task={task} onSubmit={(input) => taskActions.updateTask(task.id, input)} />;
}
