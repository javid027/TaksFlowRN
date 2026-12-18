/**
 * The chart through a screen reader: each bar is a button whose name carries
 * the data, and the selected bar is announced as selected. Reanimated runs
 * here via setUpTests() (jest.setup.ts); the animated heights don't matter.
 *
 * Labels use the DEVICE locale ("Thursday, December 17" vs "Thursday, 17
 * December"), so assertions match day number + count, not word order.
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { WeeklyBarChart } from '@/features/statistics/components/WeeklyBarChart';
import { completionsByDay, lastSevenDays } from '@/features/statistics/model/statistics';
import { at, iso, makeTask } from '@/test/factories';
import { renderWithProviders } from '@/test/render';

const now = at(2026, 12, 17, 15);
const bars = lastSevenDays(
  completionsByDay([makeTask({ completedAt: iso(2026, 12, 17) }), makeTask({ completedAt: iso(2026, 12, 15) }), makeTask({ completedAt: iso(2026, 12, 15) })]),
  now,
);

it('names every bar with its day and count', async () => {
  await renderWithProviders(<WeeklyBarChart bars={bars} selectedKey="2026-12-17" onSelect={jest.fn()} />);
  const buttons = screen.getAllByRole('button');
  expect(buttons).toHaveLength(7);
  expect(screen.getByRole('button', { name: /^Today, .*\b17\b.*: 1 task completed$/ })).toBeSelected();
  expect(screen.getByRole('button', { name: /\b15\b.*: 2 tasks completed$/ })).not.toBeSelected();
});

it('reports the tapped day', async () => {
  const onSelect = jest.fn();
  await renderWithProviders(<WeeklyBarChart bars={bars} selectedKey="2026-12-17" onSelect={onSelect} />);
  await fireEvent.press(screen.getByRole('button', { name: /\b15\b.*: 2 tasks completed$/ }));
  expect(onSelect).toHaveBeenCalledWith('2026-12-15');
});
