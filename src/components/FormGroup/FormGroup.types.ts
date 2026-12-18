import type { JSX, ReactNode } from 'react';

export interface FormGroupProps {
  title?: string;
  footer?: string;
  children: ReactNode;
}

export type FormGroupComponent = (props: FormGroupProps) => JSX.Element;
