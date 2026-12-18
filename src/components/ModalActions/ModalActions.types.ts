import type { JSX } from 'react';

/** Header actions of a create/edit modal: dismiss without saving, or confirm. */
export interface ModalActionsProps {
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
  canSave?: boolean;
}

export type ModalActionsComponent = (props: ModalActionsProps) => JSX.Element;
