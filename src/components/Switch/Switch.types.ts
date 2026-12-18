import type { JSX } from 'react';

export interface SwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  /** Required: a switch has no visible label of its own; the row label must be announced. */
  accessibilityLabel: string;
  testID?: string;
}

export type SwitchComponent = (props: SwitchProps) => JSX.Element;
