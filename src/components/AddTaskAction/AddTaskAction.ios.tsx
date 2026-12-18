/**
 * AddTaskAction — iOS: a `+` button in the navigation bar.
 *
 * Kind: (3) native-backed. `Stack.Toolbar.Button` becomes a real
 * `UIBarButtonItem(systemImage: "plus")` on the *enclosing* stack screen's
 * navigation bar, with the iOS 26 glass background, system highlight and
 * VoiceOver "button" trait. Rendering it inside the page (not the layout)
 * lets each screen declare its own bar items, like SwiftUI's `.toolbar {}`.
 *
 * HIG: iOS has no FAB. The primary create action lives in the nav bar
 * (or in a bottom toolbar).
 */
import { Stack } from 'expo-router';

import type { AddTaskActionComponent } from './AddTaskAction.types';

export const AddTaskAction: AddTaskActionComponent = ({ onPress }) => (
  <Stack.Toolbar placement="right">
    <Stack.Toolbar.Button icon="plus" accessibilityLabel="New task" onPress={onPress} />
  </Stack.Toolbar>
);
