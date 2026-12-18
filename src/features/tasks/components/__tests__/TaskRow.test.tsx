/**
 * TaskRow through the eyes of a user, including a screen-reader user:
 * queries go by role and accessible name, never by test IDs or styles.
 * Runs in both Jest projects, so the iOS and the Android checkbox are covered.
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { TaskRow, type TaskRowProps } from '@/features/tasks/components/TaskRow';
import { iso, makeTask } from '@/test/factories';
import { renderWithProviders } from '@/test/render';

async function renderRow(overrides: Partial<TaskRowProps> = {}) {
  const props: TaskRowProps = {
    task: makeTask({ title: 'Write report', dueAt: iso(2026, 12, 17, 15), hasDueTime: true, priority: 'high' }),
    dueLabel: 'Today, 3:00 PM',
    overdue: false,
    projectName: 'Work',
    onToggle: jest.fn(),
    onPress: jest.fn(),
    onPostpone: jest.fn(),
    backgroundColor: 'white',
    ...overrides,
  };
  await renderWithProviders(<TaskRow {...props} />);
  return props;
}

it('shows title and meta line', async () => {
  await renderRow();
  expect(screen.getByText('Write report')).toBeOnTheScreen();
  expect(screen.getByText('Today, 3:00 PM · Work')).toBeOnTheScreen();
});

it('opens details on press', async () => {
  const props = await renderRow();
  await fireEvent.press(screen.getByText('Write report'));
  expect(props.onPress).toHaveBeenCalledWith(props.task.id);
});

it('exposes swipe actions as accessibility actions (VoiceOver rotor / TalkBack menu)', async () => {
  const props = await renderRow();
  const row = screen.getByHintText('Opens task details');
  expect(row.props.accessibilityActions).toEqual([
    { name: 'toggle', label: 'Complete' },
    { name: 'postpone', label: 'Move to tomorrow' },
  ]);

  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'postpone' } });
  expect(props.onPostpone).toHaveBeenCalledWith(props.task.id);
  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'toggle' } });
  expect(props.onToggle).toHaveBeenCalledWith(props.task.id);
});

it('completed task: offers "Mark incomplete" and no postpone', async () => {
  await renderRow({ task: makeTask({ title: 'Done thing', completedAt: iso(2026, 12, 17) }) });
  expect(screen.getByHintText('Opens task details').props.accessibilityActions).toEqual([{ name: 'toggle', label: 'Mark incomplete' }]);
});
