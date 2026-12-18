import type { JSX, ReactNode } from 'react';

import type { IconName } from '@/components/Icon';

export interface ListSectionProps {
  title?: string;
  footer?: string;
  /** ListRow elements. Non-element children (null, false) are skipped. */
  children: ReactNode;
}

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  /** Control or value on the trailing edge (Switch, DateField, text). */
  trailing?: ReactNode;
  /** Makes the whole row pressable. Rows with an interactive `trailing` usually omit it. */
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
}

export type ListSectionComponent = (props: ListSectionProps) => JSX.Element;
export type ListRowComponent = (props: ListRowProps) => JSX.Element;
