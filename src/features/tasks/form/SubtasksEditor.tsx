/**
 * Subtasks editor: a dynamic list of rows bound with `useFieldArray`.
 *
 * `useFieldArray` gives each row a stable `field.id` (used as React key), so
 * typing in row 3 and then deleting row 1 doesn't move text between inputs.
 * Index-based keys would.
 *
 * Inputs are RN core TextInputs on both platforms: one native Compose/SwiftUI
 * host per row would be too heavy for a list that can grow (Phase 2 rule).
 */
import { Controller, useFieldArray, type Control } from 'react-hook-form';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Icon } from '@/components/Icon';
import { ListSection } from '@/components/List';
import { TaskCheckbox } from '@/components/TaskCheckbox';
import { priorityColors, spacing, useTheme } from '@/core/theme';

import type { TaskFormValues } from './taskFormSchema';

function newSubtaskId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function SubtasksEditor({ control }: { control: Control<TaskFormValues> }) {
  const { colors, typography, scheme } = useTheme();
  const { fields, append, remove } = useFieldArray({ control, name: 'subtasks' });

  return (
    <ListSection title="Subtasks">
      {fields.map((field, index) => (
        <View key={field.id} style={styles.row}>
          <Controller
            control={control}
            name={`subtasks.${index}.done`}
            render={({ field: { value, onChange } }) => (
              <TaskCheckbox checked={value} onToggle={() => onChange(!value)} label={`subtask ${index + 1}`} />
            )}
          />
          <Controller
            control={control}
            name={`subtasks.${index}.title`}
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <View style={styles.inputWrap}>
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Subtask"
                  placeholderTextColor={colors.textSecondary}
                  autoFocus={value === ''}
                  returnKeyType="done"
                  accessibilityLabel={`Subtask ${index + 1}`}
                  style={[typography.body, styles.input, { color: colors.textPrimary }]}
                />
                {error ? (
                  <AppText variant="caption" style={{ color: priorityColors.high[scheme] }}>
                    {error.message}
                  </AppText>
                ) : null}
              </View>
            )}
          />
          <Pressable
            onPress={() => remove(index)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Remove subtask ${index + 1}`}
            android_ripple={{ color: colors.pressedOverlay, borderless: true, radius: 20 }}
          >
            <Icon name="remove" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={() => append({ id: newSubtaskId(), title: '', done: false })}
        accessibilityRole="button"
        android_ripple={{ color: colors.pressedOverlay }}
        style={styles.row}
      >
        <Icon name="add" size={22} color={colors.accent} />
        <AppText variant="body" tone="accent">
          Add subtask
        </AppText>
      </Pressable>
    </ListSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 52 },
  inputWrap: { flex: 1, paddingVertical: spacing.sm },
  input: { padding: 0 },
});
