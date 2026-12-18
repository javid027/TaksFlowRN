import type { JSX } from 'react';

/**
 * The screen's primary "create" action. One contract, two genuinely different
 * platform expressions:
 *  - iOS:     a `+` bar button in the navigation bar (Reminders, Notes, Mail)
 *  - Android: a Floating Action Button above the content (Material)
 * The screen just renders <AddTaskAction /> and doesn't know which it got.
 */
export interface AddTaskActionProps {
  onPress: () => void;
}

export type AddTaskActionComponent = (props: AddTaskActionProps) => JSX.Element;
