import type { JSX } from 'react';

export interface TextFieldProps {
  /** Visible label on Android (floating), placeholder + a11y label on iOS. */
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  testID?: string;
}

export type TextFieldComponent = (props: TextFieldProps) => JSX.Element;
