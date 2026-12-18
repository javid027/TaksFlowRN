export interface ConfirmDestructiveOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
}

/** Resolves true only if the user picked the destructive action. */
export type ConfirmDestructive = (options: ConfirmDestructiveOptions) => Promise<boolean>;
