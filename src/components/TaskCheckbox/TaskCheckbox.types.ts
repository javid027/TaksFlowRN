import type { JSX } from 'react';

export interface TaskCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  /** Announced as "Complete <label>" / "Mark <label> incomplete". */
  label: string;
}

export type TaskCheckboxComponent = (props: TaskCheckboxProps) => JSX.Element;
