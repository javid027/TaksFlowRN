import { addDays, dayKey, isSameDay, parseDayKey, startOfDay } from '@/core/date/days';
import { formatDueLabel } from '@/core/date/relative';
import { at, iso } from '@/test/factories';

describe('days', () => {
  it('runs in the pinned time zone', () => {
    // Guards the whole suite: every other date test assumes New York.
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('America/New_York');
  });

  it('addDays keeps the wall-clock time across the DST spring-forward', () => {
    // US DST starts Sun Mar 8 2026: that day has 23 hours.
    const sat9 = at(2026, 3, 7, 9);
    const sun9 = addDays(sat9, 1);
    expect(sun9.getHours()).toBe(9);
    expect(sun9.getTime() - sat9.getTime()).toBe(23 * 3_600_000); // not 24 h: why ms math is wrong
  });

  it('startOfDay is local midnight', () => {
    const d = startOfDay(at(2026, 12, 17, 15, 42));
    expect([d.getHours(), d.getMinutes(), d.getDate()]).toEqual([0, 0, 17]);
  });

  it('dayKey uses local components, not UTC', () => {
    // 23:30 in New York is already the next day in UTC.
    expect(dayKey(at(2026, 12, 17, 23, 30))).toBe('2026-12-17');
  });

  it('parseDayKey round-trips and rejects overflow and junk', () => {
    expect(isSameDay(parseDayKey('2026-02-28') as Date, at(2026, 2, 28))).toBe(true);
    expect(parseDayKey('2026-02-31')).toBeNull();
    expect(parseDayKey('17/12/2026')).toBeNull();
  });
});

describe('formatDueLabel', () => {
  const now = at(2026, 12, 17, 12); // Thursday

  it.each([
    [iso(2026, 12, 17), false, 'Today'],
    [iso(2026, 12, 18), false, 'Tomorrow'],
    [iso(2026, 12, 16), false, 'Yesterday'],
    [iso(2026, 12, 21), false, 'Mon'],
    [iso(2027, 1, 15), false, 'Jan 15'],
  ])('%s → %s', (dueAt, hasTime, expected) => {
    expect(formatDueLabel(dueAt, hasTime, now, 'en-US')).toBe(expected);
  });

  it('adds the time for timed tasks', () => {
    expect(formatDueLabel(iso(2026, 12, 17, 15), true, now, 'en-US')).toMatch(/^Today, 3:00\sPM$/);
  });
});
