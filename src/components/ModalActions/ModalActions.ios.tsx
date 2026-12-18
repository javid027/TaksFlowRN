/**
 * ModalActions — iOS sheet bar buttons: "Cancel" leading, bold "Done/Save" trailing.
 *
 * Kind: (3) native-backed. Both become `UIBarButtonItem`s on the sheet's
 * navigation bar; `variant="done"` is the system's emphasized
 * (`.done` / prominent) style, exactly as in Calendar's "New Event" sheet.
 */
import { Stack } from 'expo-router';

import type { ModalActionsComponent } from './ModalActions.types';

export const ModalActions: ModalActionsComponent = ({ onCancel, onSave, saveLabel = 'Save', canSave = true }) => (
  <>
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.Button onPress={onCancel}>Cancel</Stack.Toolbar.Button>
    </Stack.Toolbar>
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button variant="done" disabled={!canSave} onPress={onSave}>
        {saveLabel}
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  </>
);
