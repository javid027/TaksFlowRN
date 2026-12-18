import { taskFormSchema, toFormValues, toTaskInput, type TaskFormValues } from '@/features/tasks/form/taskFormSchema';
import { at, iso, makeTask } from '@/test/factories';

const now = at(2026, 12, 17, 15, 20);
const valid = (overrides: Partial<TaskFormValues> = {}): TaskFormValues => ({ ...toFormValues(undefined, now), title: 'Buy milk', ...overrides });

function issues(values: TaskFormValues) {
  const result = taskFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
}

describe('taskFormSchema', () => {
  it('accepts a minimal task', () => {
    expect(issues(valid())).toEqual([]);
  });

  it('rejects blank (whitespace) titles and blank subtasks', () => {
    expect(issues(valid({ title: '   ' }))).toEqual(['title: Give the task a title.']);
    expect(issues(valid({ subtasks: [{ id: 's1', title: ' ', done: false }] }))).toEqual([
      'subtasks.0.title: Subtasks need a title, or remove them.',
    ]);
  });

  it('cross-field: repeat and reminder need a due date', () => {
    expect(issues(valid({ hasDueDate: false, repeat: 'daily', reminder: '15' }))).toEqual([
      'repeat: Repeating tasks need a due date.',
      'reminder: Reminders need a due date.',
    ]);
  });
});

describe('form ↔ model mapping', () => {
  it('new task defaults to the next full hour, no due date', () => {
    const v = toFormValues(undefined, now);
    expect(v.hasDueDate).toBe(false);
    expect(v.dueAt).toEqual(at(2026, 12, 17, 16));
  });

  it('late evening defaults to tomorrow 9:00', () => {
    expect(toFormValues(undefined, at(2026, 12, 17, 22, 10)).dueAt).toEqual(at(2026, 12, 18, 9));
  });

  it('all-day tasks are stored at local midnight, trimmed, with None project as null', () => {
    const input = toTaskInput(valid({ title: '  Buy milk ', hasDueDate: true, hasDueTime: false, dueAt: at(2026, 12, 18, 14, 30) }));
    expect(input).toMatchObject({ title: 'Buy milk', dueAt: iso(2026, 12, 18), hasDueTime: false, projectId: null });
  });

  it('dropping the due date also drops repeat and reminder', () => {
    const input = toTaskInput(valid({ hasDueDate: false, repeat: 'weekly', reminder: '60' }));
    expect(input).toMatchObject({ dueAt: null, repeat: 'none', reminderMinutesBefore: null });
  });

  it('round-trips an existing task', () => {
    const task = makeTask({ title: 'Call', dueAt: iso(2026, 12, 18, 10), hasDueTime: true, reminderMinutesBefore: 15, repeat: 'weekly' });
    const back = toTaskInput(toFormValues(task, now));
    expect(back).toMatchObject({ title: 'Call', dueAt: task.dueAt, hasDueTime: true, reminderMinutesBefore: 15, repeat: 'weekly' });
  });
});
