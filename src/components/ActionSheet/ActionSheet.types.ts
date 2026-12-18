import type { JSX } from 'react';

export interface SheetAction<K extends string = string> {
  key: K;
  label: string;
  destructive?: boolean;
}

/**
 * Declarative contract: the parent owns `visible` (like Compose's
 * `if (show) ModalBottomSheet(...)`), the sheet reports back via callbacks.
 * Exactly one of onAction / onDismiss fires per presentation, and the parent
 * must set visible=false in both.
 */
export interface ActionSheetProps<K extends string = string> {
  visible: boolean;
  title?: string;
  message?: string;
  actions: readonly SheetAction<K>[];
  onAction: (key: K) => void;
  onDismiss: () => void;
}

export type ActionSheetComponent = <K extends string>(props: ActionSheetProps<K>) => JSX.Element | null;
