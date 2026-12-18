import { compareTasks, isOverdue, nextDueDate, reminderTimeFor, selectTodayTasks } from '@/features/tasks/model';
import { at, iso, makeTask } from '@/test/factories';

const now = at(2026, 12, 17, 15, 0);

describe('isOverdue', () => {
  it('timed task: overdue once its time has passed', () => {
    expect(isOverdue(makeTask({ dueAt: iso(2026, 12, 17, 14, 59), hasDueTime: true }), now)).toBe(true);
    expect(isOverdue(makeTask({ dueAt: iso(2026, 12, 17, 15, 1), hasDueTime: true }), now)).toBe(false);
  });

  it('all-day task: overdue only from the next day', () => {
    expect(isOverdue(makeTask({ dueAt: iso(2026, 12, 17) }), now)).toBe(false);
    expect(isOverdue(makeTask({ dueAt: iso(2026, 12, 16) }), now)).toBe(true);
  });

  it('never for completed or undated tasks', () => {
    expect(isOverdue(makeTask({ dueAt: iso(2026, 12, 1), completedAt: iso(2026, 12, 2) }), now)).toBe(false);
    expect(isOverdue(makeTask(), now)).toBe(false);
  });
});

describe('selectTodayTasks', () => {
  it('returns due-today plus overdue, sorted incomplete-first by due time', () => {
    const overdue = makeTask({ title: 'old', dueAt: iso(2026, 12, 15, 17), hasDueTime: true });
    const later = makeTask({ title: 'later', dueAt: iso(2026, 12, 17, 18), hasDueTime: true });
    const done = makeTask({ title: 'done', dueAt: iso(2026, 12, 17, 9), hasDueTime: true, completedAt: iso(2026, 12, 17, 10) });
    const tomorrow = makeTask({ title: 'tomorrow', dueAt: iso(2026, 12, 18) });
    const undated = makeTask({ title: 'someday' });

    const titles = selectTodayTasks([later, tomorrow, done, undated, overdue], now).map((t) => t.title);
    expect(titles).toEqual(['old', 'later', 'done']);
  });
});

describe('compareTasks', () => {
  it('breaks due-time ties by priority, then title', () => {
    const due = iso(2026, 12, 17, 9);
    const a = makeTask({ title: 'b', dueAt: due, priority: 'low' });
    const b = makeTask({ title: 'a', dueAt: due, priority: 'low' });
    const c = makeTask({ title: 'z', dueAt: due, priority: 'high' });
    expect([a, b, c].sort(compareTasks).map((t) => t.title)).toEqual(['z', 'a', 'b']);
  });
});

describe('nextDueDate', () => {
  it('daily keeps 9:00 across DST', () => {
    const next = nextDueDate(at(2026, 3, 7, 9), 'daily');
    expect([next.getDate(), next.getHours()]).toEqual([8, 9]);
  });

  it('weekdays skips the weekend', () => {
    expect(nextDueDate(at(2026, 12, 18, 9), 'weekdays').getDate()).toBe(21); // Fri → Mon
  });

  it('monthly clamps to the end of shorter months', () => {
    expect(nextDueDate(at(2027, 1, 31, 9), 'monthly')).toEqual(at(2027, 2, 28, 9));
    expect(nextDueDate(at(2028, 1, 31, 9), 'monthly')).toEqual(at(2028, 2, 29, 9)); // leap year
  });
});

describe('reminderTimeFor', () => {
  it('timed: due minus offset', () => {
    const task = makeTask({ dueAt: iso(2026, 12, 18, 10), hasDueTime: true, reminderMinutesBefore: 15 });
    expect(reminderTimeFor(task, now)).toEqual(at(2026, 12, 18, 9, 45));
  });

  it('all-day: 9:00 on the due day', () => {
    const task = makeTask({ dueAt: iso(2026, 12, 18), reminderMinutesBefore: 0 });
    expect(reminderTimeFor(task, now)).toEqual(at(2026, 12, 18, 9));
  });

  it('null when in the past, completed, or no reminder', () => {
    expect(reminderTimeFor(makeTask({ dueAt: iso(2026, 12, 17, 14), hasDueTime: true, reminderMinutesBefore: 0 }), now)).toBeNull();
    expect(reminderTimeFor(makeTask({ dueAt: iso(2026, 12, 18), reminderMinutesBefore: 0, completedAt: iso(2026, 12, 17) }), now)).toBeNull();
    expect(reminderTimeFor(makeTask({ dueAt: iso(2026, 12, 18) }), now)).toBeNull();
  });
});
