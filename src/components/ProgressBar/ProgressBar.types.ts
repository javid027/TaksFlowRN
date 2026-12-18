import type { JSX } from 'react';

export interface ProgressBarProps {
  /** 0…1 */
  value: number;
  accessibilityLabel: string;
}

export type ProgressBarComponent = (props: ProgressBarProps) => JSX.Element;
