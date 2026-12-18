/**
 * HeaderAction — iOS: a UIBarButtonItem with an SF Symbol (via Stack.Toolbar).
 * Kind: (3) native-backed.
 */
import { Stack } from 'expo-router';

import { icons } from '@/components/Icon';

import type { HeaderActionComponent } from './HeaderAction.types';

export const HeaderAction: HeaderActionComponent = ({ icon, accessibilityLabel, onPress }) => (
  <Stack.Toolbar placement="right">
    <Stack.Toolbar.Button icon={icons[icon].ios} accessibilityLabel={accessibilityLabel} onPress={onPress} />
  </Stack.Toolbar>
);
