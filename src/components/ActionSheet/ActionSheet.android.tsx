/**
 * ActionSheet — Android (Material 3).
 *
 * Kind: (3) native-backed third-party component: Compose `ModalBottomSheet`
 * with `ListItem` rows from `@expo/ui/jetpack-compose`. It is the real M3 sheet:
 * scrim, drag handle, swipe-to-dismiss, predictive back, and edge-to-edge
 * insets are all Compose's.
 *
 * Everything inside `<Host>` is a Compose tree. `ListItem`, `Text` and
 * `clickable` are Compose nodes, not RN views. That is why we cannot drop
 * an RN `<AppText>` in here: the two UI systems only meet at the Host boundary.
 *
 * M3 has no separate "Cancel" row: dismissal is swipe down, scrim tap or Back.
 */
import { Column, Host, ListItem, ModalBottomSheet, Text } from '@expo/ui/jetpack-compose';
import { clickable, padding } from '@expo/ui/jetpack-compose/modifiers';

import { useTheme, type ColorScheme } from '@/core/theme';

import type { ActionSheetComponent } from './ActionSheet.types';

export const ActionSheet: ActionSheetComponent = ({ visible, title, message, actions, onAction, onDismiss }) => {
  const { scheme } = useTheme();
  if (!visible) return null;

  return (
    <Host matchContents colorScheme={scheme}>
      <ModalBottomSheet onDismissRequest={onDismiss} skipPartiallyExpanded>
        <Column modifiers={[padding(0, 0, 0, 24)]}>
          {title || message ? (
            <Column modifiers={[padding(16, 0, 16, 8)]}>
              {title ? <Text style={{ typography: 'titleMedium' }}>{title}</Text> : null}
              {message ? <Text style={{ typography: 'bodyMedium' }}>{message}</Text> : null}
            </Column>
          ) : null}
          {actions.map((action) => (
            <ListItem
              key={action.key}
              // ListItem defaults to the `surface` role, but the sheet is
              // `surfaceContainerLow`. Transparent lets the sheet color show through.
              colors={{ containerColor: 'transparent' }}
              modifiers={[clickable(() => onAction(action.key))]}
            >
              <ListItem.HeadlineContent>
                {/* Destructive actions use the M3 error role, the Android
                    counterpart of iOS's red destructive button. */}
                <Text color={action.destructive ? errorColor(scheme) : undefined}>{action.label}</Text>
              </ListItem.HeadlineContent>
            </ListItem>
          ))}
        </Column>
      </ModalBottomSheet>
    </Host>
  );
};

/** M3 baseline error role. Not part of ThemeColors because only sheets/dialogs need it so far. */
function errorColor(scheme: ColorScheme): string {
  return scheme === 'dark' ? '#FFB4AB' : '#BA1A1A';
}
