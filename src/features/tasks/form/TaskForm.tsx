/**
 * TaskForm — shared by "New task" and "Edit task".
 *
 * React Hook Form in one paragraph: the form keeps values in a ref-based
 * store (not React state), so typing in one field doesn't re-render the
 * whole form. `Controller` bridges each controlled component to that store.
 * `useWatch` subscribes to just the fields this component needs for
 * conditional UI. `zodResolver` runs the Zod schema on submit (then on every
 * change) and maps issues to `fieldState.error`.
 *
 * Every control here is a platform component from Phase 2 (DateField, Switch)
 * or Phase 5 (TextField, SelectField), so the form code itself has no
 * platform branches: the platform look lives entirely in the components.
 */
import { useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { FormGroup } from '@/components/FormGroup';
import { ListRow, ListSection } from '@/components/List';
import { ModalActions } from '@/components/ModalActions';
import { ScreenScrollView } from '@/components/ScreenScrollView/ScreenScrollView';
import { SelectField, type SelectOption } from '@/components/SelectField';
import { Switch } from '@/components/Switch';
import { TextField } from '@/components/TextField';
import { haptics } from '@/core/haptics/haptics';
import { spacing, type Priority } from '@/core/theme';

import { REPEAT_LABELS, type Repeat, type Task } from '../model';
import { ensureReminderPermission } from '../reminderSync';
import { selectProjects, useTaskStore, type TaskInput } from '../store/taskStore';
import { SubtasksEditor } from './SubtasksEditor';
import { REMINDER_OPTIONS, taskFormSchema, toFormValues, toTaskInput, type ReminderKey, type TaskFormValues } from './taskFormSchema';
import { useDiscardGuard } from './useDiscardGuard';

const PRIORITY_OPTIONS: readonly SelectOption<Priority>[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];
const REPEAT_OPTIONS = (Object.keys(REPEAT_LABELS) as Repeat[]).map((value) => ({ value, label: REPEAT_LABELS[value] }));
const REMINDER_SELECT = (Object.keys(REMINDER_OPTIONS) as ReminderKey[]).map((value) => ({ value, label: REMINDER_OPTIONS[value].label }));

export interface TaskFormProps {
  /** Undefined = create. */
  task?: Task;
  /** Create only: pre-schedule on this day (from Calendar). */
  initialDueDay?: Date;
  onSubmit: (input: TaskInput) => void;
}

export function TaskForm({ task, initialDueDay, onSubmit }: TaskFormProps) {
  // Computed once: default due time must not drift while the form is open.
  const defaults = useMemo(() => toFormValues(task, new Date(), initialDueDay), [task, initialDueDay]);
  const projects = useTaskStore(selectProjects);
  const projectOptions = useMemo<readonly SelectOption<string>[]>(
    () => [{ value: '', label: 'None' }, ...projects.map((p) => ({ value: p.id, label: p.name }))],
    [projects],
  );

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isDirty, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: defaults,
    // Validate on the first submit, then live as the user fixes things. "onTouched"
    // flagged the empty title as soon as the modal's opening transition took focus away.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const [title, hasDueDate, hasDueTime] = useWatch({ control, name: ['title', 'hasDueDate', 'hasDueTime'] });
  const { allowNextExit } = useDiscardGuard(isDirty && !isSubmitting);

  const save = handleSubmit(
    (values) => {
      const input = toTaskInput(values);
      onSubmit(input);
      haptics.success();
      allowNextExit();
      router.back();
      // Ask for notification permission in context: right after saving a reminder.
      if (input.reminderMinutesBefore !== null) void ensureReminderPermission();
    },
    () => haptics.warning(), // validation failed
  );

  const isEditing = task !== undefined;
  const canSave = title.trim().length > 0 && (!isEditing || isDirty);

  return (
    <ScreenScrollView>
      <ModalActions onCancel={() => router.back()} onSave={() => void save()} saveLabel={isEditing ? 'Done' : 'Add'} canSave={canSave} />

      <FormGroup>
        <Controller
          control={control}
          name="title"
          render={({ field, fieldState }) => (
            <TextField
              label="Title"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              autoFocus={!isEditing}
            />
          )}
        />
        <Controller
          control={control}
          name="notes"
          render={({ field, fieldState }) => (
            <TextField label="Notes" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} multiline />
          )}
        />
      </FormGroup>

      <ListSection title="Schedule">
        <ListRow
          title="Due date"
          icon="calendar"
          trailing={
            <Controller
              control={control}
              name="hasDueDate"
              render={({ field }) => (
                <Switch
                  value={field.value}
                  accessibilityLabel="Due date"
                  onValueChange={(on) => {
                    field.onChange(on);
                    // Keep dependent fields consistent with the schema's cross-field rules.
                    if (!on) {
                      setValue('hasDueTime', false, { shouldDirty: true });
                      setValue('repeat', 'none', { shouldDirty: true });
                      setValue('reminder', 'none', { shouldDirty: true });
                    }
                  }}
                />
              )}
            />
          }
        />
        {hasDueDate ? (
          <ListRow
            title="Day"
            trailing={
              <Controller
                control={control}
                name="dueAt"
                render={({ field }) => <DateField mode="date" value={field.value} onChange={field.onChange} accessibilityLabel="Due day" />}
              />
            }
          />
        ) : null}
        {hasDueDate ? (
          <ListRow
            title="Time"
            icon="clock"
            trailing={
              <Controller
                control={control}
                name="hasDueTime"
                render={({ field }) => <Switch value={field.value} onValueChange={field.onChange} accessibilityLabel="Due time" />}
              />
            }
          />
        ) : null}
        {hasDueDate && hasDueTime ? (
          <ListRow
            title="At"
            trailing={
              <Controller
                control={control}
                name="dueAt"
                render={({ field }) => <DateField mode="time" value={field.value} onChange={field.onChange} accessibilityLabel="Due time" />}
              />
            }
          />
        ) : null}
        {hasDueDate ? (
          <Controller
            control={control}
            name="repeat"
            render={({ field }) => <SelectField label="Repeat" icon="repeat" value={field.value} options={REPEAT_OPTIONS} onChange={field.onChange} />}
          />
        ) : null}
        {hasDueDate ? (
          <Controller
            control={control}
            name="reminder"
            render={({ field }) => <SelectField label="Reminder" icon="bell" value={field.value} options={REMINDER_SELECT} onChange={field.onChange} />}
          />
        ) : null}
      </ListSection>

      <ListSection title="Details">
        <Controller
          control={control}
          name="priority"
          render={({ field }) => <SelectField label="Priority" icon="flag" value={field.value} options={PRIORITY_OPTIONS} onChange={field.onChange} />}
        />
        <Controller
          control={control}
          name="projectId"
          render={({ field }) => <SelectField label="Project" icon="folder" value={field.value} options={projectOptions} onChange={field.onChange} />}
        />
      </ListSection>

      <SubtasksEditor control={control} />
      <View style={styles.bottomSpace} />
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({ bottomSpace: { height: spacing.xl } });
