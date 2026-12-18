/**
 * Blocks leaving a screen with unsaved edits, whatever the exit route:
 *  - Cancel / ✕ button        → router.back()
 *  - iOS swipe-down on the sheet (react-native-screens turns preventRemove
 *    into `isModalInPresentation`, so the sheet resists and asks)
 *  - Android Back / predictive back gesture
 *
 * `usePreventRemove` is React Navigation's API (re-exported by Expo Router).
 * When the screen is about to be removed and `prevent` is true, it hands us
 * the navigation action; we re-dispatch it only if the user confirms.
 *
 * `allowNextExit()` lets a successful Save leave without prompting.
 *
 * Android analogy: `OnBackPressedCallback(enabled = isDirty)`.
 * Flutter analogy: `PopScope(canPop: !isDirty, onPopInvoked: …)`.
 */
import { useCallback, useRef } from 'react';
import { useNavigation, usePreventRemove } from 'expo-router';

import { confirmDestructive } from '@/core/dialogs/confirmDestructive';

export function useDiscardGuard(dirty: boolean) {
  const navigation = useNavigation();
  const allowExit = useRef(false);

  usePreventRemove(dirty, ({ data }) => {
    if (allowExit.current) {
      navigation.dispatch(data.action);
      return;
    }
    void confirmDestructive({
      title: 'Discard changes?',
      message: 'Your edits to this task will be lost.',
      confirmLabel: 'Discard changes',
      cancelLabel: 'Keep editing',
    }).then((discard) => {
      if (discard) navigation.dispatch(data.action);
    });
  });

  const allowNextExit = useCallback(() => {
    allowExit.current = true;
  }, []);

  return { allowNextExit };
}
