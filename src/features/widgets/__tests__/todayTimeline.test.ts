import { buildTodayTimeline, widgetPropsAt } from '@/features/widgets/todayTimeline';
import { at, iso, makeTask } from '@/test/factories';

const now = at(2026, 12, 17, 15);

describe('widgetPropsAt', () => {
  it('lists open tasks for today with overdue ones counted', () => {
    const props = widgetPropsAt(
      [
        makeTask({ title: 'late', dueAt: iso(2026, 12, 16, 9), hasDueTime: true }),
        makeTask({ title: 'soon', dueAt: iso(2026, 12, 17, 18), hasDueTime: true }),
        makeTask({ title: 'done', dueAt: iso(2026, 12, 17, 9), hasDueTime: true, completedAt: iso(2026, 12, 17, 9) }),
      ],
      now,
      'en-US',
    );
    expect(props.rows.map((r) => [r.title, r.overdue])).toEqual([
      ['late', true],
      ['soon', false],
    ]);
    expect(props).toMatchObject({ total: 2, overdueCount: 1 });
    expect(props.rows[0]?.label).toBe('Yesterday');
    expect(props.rows[1]?.label).toMatch(/^6:00\sPM$/);
  });
});

describe('buildTodayTimeline', () => {
  const tasks = [
    makeTask({ title: 'meeting', dueAt: iso(2026, 12, 17, 16), hasDueTime: true }),
    makeTask({ title: 'tomorrow', dueAt: iso(2026, 12, 18) }),
  ];
  const timeline = buildTodayTimeline(tasks, now);

  it('has entries for now, the overdue flip and each midnight, in order', () => {
    expect(timeline.map((e) => e.date)).toEqual([now, at(2026, 12, 17, 16, 1), at(2026, 12, 18), at(2026, 12, 19)]);
  });

  it('flips the meeting to overdue just after its time', () => {
    expect(timeline[0]?.props.rows[0]).toMatchObject({ title: 'meeting', overdue: false });
    expect(timeline[1]?.props.rows[0]).toMatchObject({ title: 'meeting', overdue: true });
  });

  it("shows tomorrow's task from midnight", () => {
    expect(timeline[1]?.props.rows.map((r) => r.title)).not.toContain('tomorrow');
    expect(timeline[2]?.props.rows.map((r) => r.title)).toContain('tomorrow');
  });
});
