/**
 * The full task list, virtualized.
 *
 * Kind: (1) RN core `SectionList` (built on VirtualizedList). Only rows
 * near the viewport are mounted; rows far outside the render window are
 * unmounted and replaced by empty space of the measured height.
 *
 * Compare:
 *  - Android RecyclerView / Compose LazyColumn *recycle* views; VirtualizedList
 *    *unmounts and remounts* React elements. That's why row components must
 *    be cheap and memoized.
 *  - Flutter ListView.builder is lazy and recycles Elements similarly.
 *  - @shopify/flash-list recycles views like RecyclerView. Worth adding only
 *    if profiling shows a problem with real data sizes (Phase 13), not up front.
 */
import { useMemo, type ReactElement } from 'react';
import { SectionList, StyleSheet } from 'react-native';

import { useTheme } from '@/core/theme';

import { selectTaskSections, type Task, type TaskSection } from '../model';
import { useTaskListBindings } from '../hooks/useTaskListBindings';
import { ItemSeparator, SectionHeader, STICKY_SECTION_HEADERS } from './taskListChrome';
import { TaskRow } from './TaskRow';

export interface TaskSectionListProps {
  tasks: readonly Task[];
  now: Date;
  header?: ReactElement;
}

export function TaskSectionList({ tasks, now, header }: TaskSectionListProps) {
  const sections = useMemo(() => selectTaskSections(tasks, now), [tasks, now]);
  const { onToggle, onPostpone, onPress, rowMeta } = useTaskListBindings(now);
  const { colors } = useTheme();

  return (
    <SectionList<Task, TaskSection>
      sections={sections}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => (
        <TaskRow
          task={item}
          {...rowMeta(item)}
          onToggle={onToggle}
          onPostpone={onPostpone}
          onPress={onPress}
          backgroundColor={colors.background}
        />
      )}
      renderSectionHeader={({ section }) => <SectionHeader title={section.title} count={section.data.length} />}
      ItemSeparatorComponent={ItemSeparator}
      ListHeaderComponent={header}
      stickySectionHeadersEnabled={STICKY_SECTION_HEADERS}
      // Large titles: UIKit insets and collapses the title against this list.
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={12}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 96 }, // clear of the Android FAB
});
