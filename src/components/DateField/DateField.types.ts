import type { JSX } from 'react';

/**
 * One field edits ONE component of a Date: its calendar day or its time of day.
 * The other component is always preserved. A task's due date and due time are
 * two rows in the form, each a DateField bound to the same Date.
 */
export type DateFieldMode = 'date' | 'time';

export interface DateFieldProps {
  value: Date;
  onChange: (next: Date) => void;
  mode: DateFieldMode;
  /** Earliest selectable calendar day (date mode only). */
  minimumDate?: Date;
  accessibilityLabel: string;
  testID?: string;
}

export type DateFieldComponent = (props: DateFieldProps) => JSX.Element;
