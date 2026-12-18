/**
 * Task form: Zod schema + mapping between form values and the domain model.
 *
 * Form values ≠ domain model, on purpose. The form needs UI-friendly shapes:
 *  - `hasDueDate` + `dueAt: Date`: the date pickers always need a Date to
 *    show, even while "No due date" is selected; the model stores null instead.
 *  - `projectId: ''` for "None" and `reminder` as a string key: SwiftUI Picker
 *    and Compose menus select by string tag.
 * `toTaskInput` / `toFormValues` are the only places that translate.
 *
 * Zod gives one definition for both the runtime validation AND the TypeScript
 * type (`z.infer`). Android analogy: a validator + data class you'd otherwise
 * keep in sync by hand. Flutter analogy: `Form` + `TextFormField.validator`s,
 * but centralized and typed.
 */
import { z } from 'zod';

import { addDays } from '@/core/date/days';

import type { Repeat, Task } from '../model';
import type { TaskInput } from '../store/taskStore';

export const REMINDER_OPTIONS = {
  none: { label: 'None', minutes: null },
  '0': { label: 'At time of task', minutes: 0 },
  '5': { label: '5 minutes before', minutes: 5 },
  '15': { label: '15 minutes before', minutes: 15 },
  '60': { label: '1 hour before', minutes: 60 },
  '1440': { label: '1 day before', minutes: 1440 },
} as const satisfies Record<string, { label: string; minutes: number | null }>;

export type ReminderKey = keyof typeof REMINDER_OPTIONS;
const REMINDER_KEYS = Object.keys(REMINDER_OPTIONS) as [ReminderKey, ...ReminderKey[]];

export const taskFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Give the task a title.').max(200, 'Keep the title under 200 characters.'),
    notes: z.string().max(2000, 'Notes are limited to 2,000 characters.'),
    priority: z.enum(['none', 'low', 'medium', 'high']),
    hasDueDate: z.boolean(),
    hasDueTime: z.boolean(),
    dueAt: z.date(),
    projectId: z.string(),
    repeat: z.enum(['none', 'daily', 'weekdays', 'weekly', 'monthly']),
    reminder: z.enum(REMINDER_KEYS),
    subtasks: z.array(
      z.object({
        id: z.string(),
        title: z.string().trim().min(1, 'Subtasks need a title, or remove them.'),
        done: z.boolean(),
      }),
    ),
  })
  // Cross-field rules: checked after each field is valid on its own.
  .superRefine((v, ctx) => {
    if (!v.hasDueDate && v.repeat !== 'none') {
      ctx.addIssue({ code: 'custom', path: ['repeat'], message: 'Repeating tasks need a due date.' });
    }
    if (!v.hasDueDate && v.reminder !== 'none') {
      ctx.addIssue({ code: 'custom', path: ['reminder'], message: 'Reminders need a due date.' });
    }
  });

export type TaskFormValues = z.infer<typeof taskFormSchema>;

function defaultDue(now: Date): Date {
  // Next full hour today; if that's past 21:00, tomorrow at 9:00.
  const d = new Date(now);
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  if (d.getHours() > 21 || d.getDate() !== now.getDate()) {
    const t = addDays(now, 1);
    t.setHours(9, 0, 0, 0);
    return t;
  }
  return d;
}

function reminderKeyFor(minutes: number | null): ReminderKey {
  const match = (Object.keys(REMINDER_OPTIONS) as ReminderKey[]).find((k) => REMINDER_OPTIONS[k].minutes === minutes);
  return match ?? 'none';
}

/**
 * @param initialDueDay for a NEW task created from the Calendar: pre-selects that
 *   day (all-day) so the user only types a title.
 */
export function toFormValues(task: Task | undefined, now: Date, initialDueDay?: Date): TaskFormValues {
  if (!task) {
    const due = initialDueDay ? new Date(initialDueDay) : defaultDue(now);
    if (initialDueDay) due.setHours(9, 0, 0, 0); // shown if the user turns on "Time"
    return {
      title: '',
      notes: '',
      priority: 'none',
      hasDueDate: initialDueDay !== undefined,
      hasDueTime: false,
      dueAt: due,
      projectId: '',
      repeat: 'none',
      reminder: 'none',
      subtasks: [],
    };
  }
  return {
    title: task.title,
    notes: task.notes,
    priority: task.priority,
    hasDueDate: task.dueAt !== null,
    hasDueTime: task.hasDueTime,
    dueAt: task.dueAt ? new Date(task.dueAt) : defaultDue(now),
    projectId: task.projectId ?? '',
    repeat: task.repeat,
    reminder: reminderKeyFor(task.reminderMinutesBefore),
    subtasks: task.subtasks,
  };
}

export function toTaskInput(v: TaskFormValues): TaskInput {
  let dueAt: string | null = null;
  if (v.hasDueDate) {
    const d = new Date(v.dueAt);
    // All-day tasks are stored at local midnight so "due today" comparisons are stable.
    if (!v.hasDueTime) d.setHours(0, 0, 0, 0);
    dueAt = d.toISOString();
  }
  return {
    title: v.title.trim(),
    notes: v.notes.trim(),
    priority: v.priority,
    dueAt,
    hasDueTime: v.hasDueDate && v.hasDueTime,
    projectId: v.projectId === '' ? null : v.projectId,
    repeat: (v.hasDueDate ? v.repeat : 'none') satisfies Repeat,
    reminderMinutesBefore: v.hasDueDate ? REMINDER_OPTIONS[v.reminder].minutes : null,
    subtasks: v.subtasks.map((s) => ({ ...s, title: s.title.trim() })),
  };
}
