import {
  activityHeatmap,
  compareWeeks,
  completionRate7d,
  completionsByDay,
  HEATMAP_WEEKS,
  lastSevenDays,
  streaks,
  totals,
} from '@/features/statistics/model/statistics';
import { at, iso, makeTask } from '@/test/factories';

const now = at(2026, 12, 17, 15); // Thursday
const doneOn = (y: number, m: number, d: number, h = 12) => makeTask({ completedAt: iso(y, m, d, h) });

describe('streaks', () => {
  it('counts back from today when today has a completion', () => {
    const byDay = completionsByDay([doneOn(2026, 12, 17), doneOn(2026, 12, 16), doneOn(2026, 12, 15)]);
    expect(streaks(byDay, now).current).toBe(3);
  });

  it('keeps yesterday’s streak alive before the first completion today', () => {
    const byDay = completionsByDay([doneOn(2026, 12, 16), doneOn(2026, 12, 15)]);
    expect(streaks(byDay, now).current).toBe(2);
  });

  it('breaks on a gap, and best remembers the longest run', () => {
    const byDay = completionsByDay([
      doneOn(2026, 12, 17),
      // gap on the 16th
      doneOn(2026, 12, 15),
      doneOn(2026, 12, 1),
      doneOn(2026, 12, 2),
      doneOn(2026, 12, 3),
      doneOn(2026, 12, 4),
    ]);
    expect(streaks(byDay, now)).toEqual({ current: 1, best: 4 });
  });

  it('runs across month and DST boundaries', () => {
    // Nov 1 2026 is the US DST fall-back day (25 hours long).
    const byDay = completionsByDay([doneOn(2026, 10, 31), doneOn(2026, 11, 1), doneOn(2026, 11, 2)]);
    expect(streaks(byDay, at(2026, 11, 2, 20)).current).toBe(3);
  });
});

describe('completionRate7d', () => {
  it('is null when nothing was due (not a misleading 0%)', () => {
    expect(completionRate7d([makeTask()], now).ratio).toBeNull();
  });

  it('counts tasks due in the last 7 days up to now', () => {
    const tasks = [
      makeTask({ dueAt: iso(2026, 12, 12), completedAt: iso(2026, 12, 12) }), // 6 days ago: in
      makeTask({ dueAt: iso(2026, 12, 17, 9), hasDueTime: true }), // due earlier today, open
      makeTask({ dueAt: iso(2026, 12, 17, 18), hasDueTime: true }), // later today: not yet due
      makeTask({ dueAt: iso(2026, 12, 10), completedAt: iso(2026, 12, 10) }), // 7 days ago: out
    ];
    expect(completionRate7d(tasks, now)).toEqual({ done: 1, due: 2, ratio: 0.5 });
  });
});

describe('weekly numbers', () => {
  it('lastSevenDays ends with today', () => {
    const bars = lastSevenDays(completionsByDay([doneOn(2026, 12, 17), doneOn(2026, 12, 17)]), now);
    expect(bars).toHaveLength(7);
    expect(bars[6]).toMatchObject({ key: '2026-12-17', count: 2, isToday: true });
    expect(bars[0]?.key).toBe('2026-12-11');
  });

  it('compareWeeks is null with no data, signed otherwise', () => {
    expect(compareWeeks(new Map(), now).delta).toBeNull();
    const byDay = completionsByDay([doneOn(2026, 12, 17), doneOn(2026, 12, 16), doneOn(2026, 12, 8)]);
    expect(compareWeeks(byDay, now)).toEqual({ thisWeek: 2, lastWeek: 1, delta: 1 });
  });

  it('totals splits completed / pending / overdue', () => {
    const tasks = [doneOn(2026, 12, 17), makeTask({ dueAt: iso(2026, 12, 16) }), makeTask()];
    expect(totals(tasks, now)).toEqual({ completed: 1, pending: 2, overdue: 1 });
  });
});

describe('activityHeatmap', () => {
  it('is weeks × 7, aligned to the week start, today in the last column', () => {
    const grid = activityHeatmap(new Map(), now, 1);
    expect(grid).toHaveLength(HEATMAP_WEEKS);
    expect(grid.every((w) => w.length === 7)).toBe(true);
    expect(grid[0]?.[0]?.date.getDay()).toBe(1); // Monday-first rows
    const last = grid[HEATMAP_WEEKS - 1] ?? [];
    expect(last.find((c) => c.key === '2026-12-17')).toBeDefined();
    expect(last.filter((c) => c.future).map((c) => c.key)).toEqual(['2026-12-18', '2026-12-19', '2026-12-20']);
  });

  it('quantizes relative to the busiest day', () => {
    const byDay = new Map([
      ['2026-12-17', 8],
      ['2026-12-16', 1],
    ]);
    const cells = activityHeatmap(byDay, now, 0).flat();
    expect(cells.find((c) => c.key === '2026-12-17')?.level).toBe(4);
    expect(cells.find((c) => c.key === '2026-12-16')?.level).toBe(1);
    expect(cells.find((c) => c.key === '2026-12-15')?.level).toBe(0);
  });
});
