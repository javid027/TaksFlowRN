/**
 * Projects and categories: list with open-task counts, inline add, delete.
 * Deleting a project unassigns its tasks; it never deletes them.
 */
import { useMemo, useState } from 'react';

import { ActionSheet, type SheetAction } from '@/components/ActionSheet';
import { AppText } from '@/components/AppText/AppText';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { ListRow, ListSection } from '@/components/List';
import { QuickAddField } from '@/components/QuickAddField/QuickAddField';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { confirmDestructive } from '@/core/dialogs/confirmDestructive';
import { haptics } from '@/core/haptics/haptics';
import { isCompleted, type Project } from '@/features/tasks/model';
import { selectProjects, selectTasks, taskActions, useTaskStore } from '@/features/tasks/store/taskStore';

const PROJECT_ACTIONS: readonly SheetAction<'delete'>[] = [{ key: 'delete', label: 'Delete project', destructive: true }];

export default function ProjectsScreen() {
  const projects = useTaskStore(selectProjects);
  const tasks = useTaskStore(selectTasks);
  const [selected, setSelected] = useState<Project | null>(null);

  const openCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of tasks) {
      if (t.projectId && !isCompleted(t)) counts.set(t.projectId, (counts.get(t.projectId) ?? 0) + 1);
    }
    return counts;
  }, [tasks]);

  const deleteProject = async (project: Project) => {
    const confirmed = await confirmDestructive({
      title: `Delete "${project.name}"?`,
      message: 'Its tasks are kept and moved to "No project".',
      confirmLabel: 'Delete project',
    });
    if (confirmed) {
      haptics.warning();
      taskActions.deleteProject(project.id);
    }
  };

  return (
    <ScreenScrollView>
      <QuickAddField onSubmit={taskActions.createProject} placeholder="New project" accessibilityHint="Creates a project" />

      {projects.length === 0 ? (
        <EmptyState icon="folder" title="No projects" message="Projects group related tasks, like Work or Home." />
      ) : (
        <ListSection title="Projects" footer="Tap a project for options.">
          {projects.map((p) => {
            const count = openCounts.get(p.id) ?? 0;
            return (
              <ListRow
                key={p.id}
                title={p.name}
                icon="folder"
                onPress={() => setSelected(p)}
                trailing={
                  <AppText variant="body" tone="secondary">
                    {count}
                  </AppText>
                }
                accessibilityHint={`${count} open tasks. Shows project options.`}
              />
            );
          })}
        </ListSection>
      )}

      <ActionSheet
        visible={selected !== null}
        title={selected?.name}
        actions={PROJECT_ACTIONS}
        onAction={() => {
          const project = selected;
          setSelected(null);
          if (project) void deleteProject(project);
        }}
        onDismiss={() => setSelected(null)}
      />
    </ScreenScrollView>
  );
}
