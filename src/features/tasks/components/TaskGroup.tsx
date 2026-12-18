/**
 * A short, titled group of TaskRows inside a platform ListSection.
 *
 * For small, bounded lists only (dashboard sections, at most a handful of rows).
 * Rows are rendered eagerly with `.map`, which is fine for ~10 items. The full
 * task list uses a virtualized SectionList instead (see tasks/TaskSectionList).
 */
import { ListSection } from '@/components/List';
import { useTheme } from '@/core/theme';

import type { Task } from '../model';
import { useTaskListBindings } from '../hooks/useTaskListBindings';
import { TaskRow } from './TaskRow';

export interface TaskGroupProps {
  title: string;
  tasks: readonly Task[];
  now: Date;
  footer?: string;
}

export function TaskGroup({ title, tasks, now, footer }: TaskGroupProps) {
  const { onToggle, onPostpone, onPress, rowMeta } = useTaskListBindings(now);
  const { colors } = useTheme();
  return (
    <ListSection title={title} footer={footer}>
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          {...rowMeta(task)}
          onToggle={onToggle}
          onPostpone={onPostpone}
          onPress={onPress}
          backgroundColor={colors.surface}
        />
      ))}
    </ListSection>
  );
}
