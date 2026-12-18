/**
 * DEV ONLY: completed-task history so the Statistics charts have something to
 * draw on a fresh emulator. Reached from Settings → Developer, never in release.
 *
 * The tasks are real rows (they persist and export like any other), so their
 * titles say "Sample" — the dataviz rule "if you simulate data, the figure
 * itself must say so" applied to a database.
 *
 * Deterministic: a seeded PRNG and stable ids, so running it twice replaces
 * the same rows instead of doubling the history.
 */
import { addDays, dayKey, startOfDay } from '@/core/date/days';
import { HEATMAP_WEEKS } from '@/features/statistics/model/statistics';
import type { Task } from '@/features/tasks/model';

const TITLES = ['Inbox zero', 'Gym', 'Read 20 pages', 'Plan tomorrow', 'Groceries', 'Review notes', 'Call back', 'Tidy desk'];

/** mulberry32: tiny seeded PRNG; Math.random() can't be seeded. */
function prng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One heatmap's worth: busier on weekdays, some empty days, and a live streak ending yesterday. */
export function createSampleHistory(now: Date, days = HEATMAP_WEEKS * 7): Task[] {
  const random = prng(20261217);
  const today = startOfDay(now);
  const tasks: Task[] = [];

  for (let ago = days; ago >= 1; ago--) {
    const day = addDays(today, -ago);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const inStreak = ago <= 6;
    const roll = random();
    const count = !inStreak && roll < (weekend ? 0.55 : 0.18) ? 0 : 1 + Math.floor(random() * (weekend ? 2 : 5));

    for (let i = 0; i < count; i++) {
      const done = new Date(day);
      done.setHours(9 + Math.floor(random() * 10), Math.floor(random() * 60));
      tasks.push({
        id: `t-sample-${dayKey(day)}-${i}`,
        title: `Sample · ${TITLES[Math.floor(random() * TITLES.length)] ?? 'Task'}`,
        notes: '',
        priority: 'none',
        dueAt: day.toISOString(),
        hasDueTime: false,
        completedAt: done.toISOString(),
        projectId: null,
        subtasks: [],
        repeat: 'none',
        reminderMinutesBefore: null,
        createdAt: addDays(day, -1).toISOString(),
      });
    }
  }
  return tasks;
}
