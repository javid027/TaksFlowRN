import { buildMonthGrid } from '@/features/calendar/model/monthGrid';
import { selectTasksOnDay, summarizeByDay } from '@/features/tasks/model';
import { at, iso, makeTask } from '@/test/factories';

describe('buildMonthGrid', () => {
  const today = at(2026, 12, 17);

  it('always 42 cells; Sunday start pads from the previous month', () => {
    const grid = buildMonthGrid(at(2026, 12, 1), today, 0); // Dec 1 2026 is a Tuesday
    expect(grid).toHaveLength(42);
    expect(grid.slice(0, 3).map((c) => [c.key, c.inMonth])).toEqual([
      ['2026-11-29', false],
      ['2026-11-30', false],
      ['2026-12-01', true],
    ]);
    expect(grid.filter((c) => c.isToday).map((c) => c.key)).toEqual(['2026-12-17']);
  });

  it('Monday start shifts the padding', () => {
    expect(buildMonthGrid(at(2026, 12, 1), today, 1)[0]?.key).toBe('2026-11-30');
  });
});

describe('summarizeByDay', () => {
  it('marks a day overdue with the same rule as task rows (timed task earlier today)', () => {
    // The Phase 8 bug: an overdue-today timed task showed a blue dot.
    const now = at(2026, 12, 17, 15);
    const s = summarizeByDay([makeTask({ dueAt: iso(2026, 12, 17, 14, 25), hasDueTime: true })], now);
    expect(s.get('2026-12-17')?.indicator).toBe('overdue');
  });

  it('selectTasksOnDay returns only that local day', () => {
    const a = makeTask({ dueAt: iso(2026, 12, 17, 23, 30), hasDueTime: true });
    const b = makeTask({ dueAt: iso(2026, 12, 18, 0, 30), hasDueTime: true });
    expect(selectTasksOnDay([a, b], at(2026, 12, 17))).toEqual([a]);
  });
});
