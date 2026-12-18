/**
 * ActionSheet — iOS.
 *
 * Kind: (1) React Native core API: `ActionSheetIOS`, which presents a real
 * `UIAlertController(preferredStyle: .actionSheet)` with a separate Cancel
 * button and red destructive actions, exactly like Mail or Photos.
 *
 * Teaching point: ActionSheetIOS is *imperative* (call a function, get a
 * callback), but our component contract is *declarative* (`visible` prop).
 * useEffect is the adapter: when `visible` flips to true we call the native
 * API once; the native callback reports the result back up. The component
 * itself renders nothing, because UIKit owns the presented view controller.
 */
import { useEffect, useEffectEvent } from 'react';
import { ActionSheetIOS } from 'react-native';

import type { ActionSheetComponent } from './ActionSheet.types';

export const ActionSheet: ActionSheetComponent = ({ visible, title, message, actions, onAction, onDismiss }) => {
  // useEffectEvent (React 19.2+): a function that always sees the LATEST props,
  // but isn't a dependency, so the effect still runs only when `visible` changes.
  // It replaces the old "write a ref during render" pattern, which the React
  // Compiler rules forbid (render must be pure).
  // Compose analogy: rememberUpdatedState(onAction) inside LaunchedEffect(visible).
  const present = useEffectEvent(() => {
    const labels = [...actions.map((a) => a.label), 'Cancel'];
    const cancelButtonIndex = labels.length - 1;
    const destructiveButtonIndex = actions.flatMap((a, i) => (a.destructive ? [i] : []));

    ActionSheetIOS.showActionSheetWithOptions(
      { title, message, options: labels, cancelButtonIndex, destructiveButtonIndex },
      (index) => {
        const picked = actions[index];
        if (index === cancelButtonIndex || !picked) onDismiss();
        else onAction(picked.key);
      },
    );
  });

  useEffect(() => {
    if (visible) present();
  }, [visible]);

  return null;
};
