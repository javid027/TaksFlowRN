/**
 * Destructive confirmation — iOS: an action sheet (UIAlertController
 * `.actionSheet`) with a red destructive button and a separate Cancel.
 * HIG: use an action sheet, not an alert, to confirm an action the user just
 * started (Delete, Discard changes).
 *
 * Kind: (1) RN core API (`ActionSheetIOS`), wrapped in a Promise so callers can
 * write `if (await confirmDestructive(...))`. That's the coroutine-style
 * equivalent of a suspend function that awaits a dialog result.
 */
import { ActionSheetIOS } from 'react-native';

import type { ConfirmDestructive } from './confirmDestructive.types';

export const confirmDestructive: ConfirmDestructive = ({ title, message, confirmLabel, cancelLabel = 'Cancel' }) =>
  new Promise((resolve) => {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, message, options: [confirmLabel, cancelLabel], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
      (index) => resolve(index === 0),
    );
  });
