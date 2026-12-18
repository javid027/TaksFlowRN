/**
 * Demo data, generated relative to "now" so the dashboard always has
 * overdue / today / upcoming items whatever day you open it.
 * Replaced by SQLite rows in Phase 6 (and seeded only in dev).
 */
import { addDays, startOfDay } from '@/core/date/days';

import type { Project, Task } from '../model/task';

export const SAMPLE_PROJECTS: Project[] = [
  { id: 'p-work', name: 'Work', color: 'indigo' },
  { id: 'p-personal', name: 'Personal', color: 'teal' },
  { id: 'p-home', name: 'Home', color: 'amber' },
  { id: 'p-health', name: 'Health', color: 'pink' },
];

function at(day: Date, hours: number, minutes = 0): string {
  const d = new Date(day);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function createSampleTasks(now: Date): Task[] {
  const today = startOfDay(now);
  const created = addDays(today, -7).toISOString();
  const base: Pick<Task, 'notes' | 'subtasks' | 'createdAt' | 'completedAt' | 'hasDueTime' | 'repeat' | 'reminderMinutesBefore'> = {
    notes: '',
    repeat: 'none',
    reminderMinutesBefore: null,
    subtasks: [],
    createdAt: created,
    completedAt: null,
    hasDueTime: true,
  };

  return [
    { ...base, id: 't1', title: 'Submit expense report', priority: 'high', dueAt: at(addDays(today, -1), 17), projectId: 'p-work' },
    { ...base, id: 't2', title: 'Team stand-up', priority: 'none', dueAt: at(today, 10), projectId: 'p-work', completedAt: at(today, 10, 15), repeat: 'weekdays' },
    { ...base, id: 't3', title: 'Review pull request #142', priority: 'high', dueAt: at(today, 15), projectId: 'p-work', notes: 'Focus on the migration and error handling.' },
    {
      ...base,
      id: 't4',
      title: 'Buy groceries',
      priority: 'medium',
      dueAt: today.toISOString(),
      hasDueTime: false,
      projectId: 'p-home',
      subtasks: [
        { id: 's1', title: 'Milk', done: true },
        { id: 's2', title: 'Eggs', done: false },
        { id: 's3', title: 'Bread', done: false },
      ],
    },
    { ...base, id: 't5', title: 'Call Mom', priority: 'low', dueAt: at(today, 19), projectId: 'p-personal', repeat: 'weekly', reminderMinutesBefore: 15 },
    { ...base, id: 't6', title: 'Dentist appointment', priority: 'medium', dueAt: at(addDays(today, 2), 11, 30), projectId: 'p-health' },
    { ...base, id: 't7', title: 'Plan next sprint', priority: 'high', dueAt: at(addDays(today, 3), 9), projectId: 'p-work' },
    { ...base, id: 't8', title: 'Renew passport', priority: 'high', dueAt: addDays(today, 10).toISOString(), hasDueTime: false, projectId: 'p-personal' },
    { ...base, id: 't9', title: 'Book flights for the holidays', priority: 'low', dueAt: addDays(today, 5).toISOString(), hasDueTime: false, projectId: 'p-personal' },
    { ...base, id: 't10', title: 'Read "Deep Work"', priority: 'none', dueAt: null, hasDueTime: false, projectId: 'p-personal' },
    { ...base, id: 't11', title: 'Organize photo library', priority: 'low', dueAt: null, hasDueTime: false, projectId: 'p-home' },
    { ...base, id: 't12', title: 'Pay rent', priority: 'high', dueAt: addDays(today, -1).toISOString(), hasDueTime: false, projectId: 'p-home', completedAt: at(addDays(today, -1), 9) },
  ];
}
