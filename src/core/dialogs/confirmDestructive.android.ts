/**
 * Destructive confirmation — Android: a Material AlertDialog.
 *
 * Kind: (1) RN core `Alert.alert`, which shows a native
 * `androidx.appcompat.app.AlertDialog` (themed by the Activity's Material theme).
 * Button order follows Android: dismissive first, confirming last (rightmost).
 * `cancelable: true` + `onDismiss` resolves false on Back / outside tap.
 */
import { Alert } from 'react-native';

import type { ConfirmDestructive } from './confirmDestructive.types';

export const confirmDestructive: ConfirmDestructive = ({ title, message, confirmLabel, cancelLabel = 'Cancel' }) =>
  new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
