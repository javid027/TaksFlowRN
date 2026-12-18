import type { JSX } from 'react';

import type { IconName } from '@/components/Icon';

export interface SelectOption<V extends string> {
  value: V;
  label: string;
}

/**
 * A labelled row that picks one value from a short list (≤ ~10 options).
 * Renders a full list row, so place it inside a ListSection.
 */
export interface SelectFieldProps<V extends string> {
  label: string;
  icon?: IconName;
  value: V;
  options: readonly SelectOption<V>[];
  onChange: (value: V) => void;
}

export type SelectFieldComponent = <V extends string>(props: SelectFieldProps<V>) => JSX.Element;
