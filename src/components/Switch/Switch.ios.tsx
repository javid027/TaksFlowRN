/**
 * Switch — iOS.
 *
 * Kind: (1) React Native core component. On iOS, `<Switch>` IS a real
 * `UISwitch` (RCTSwitchComponentView wraps it), so we get the exact system
 * control, its haptic "tick" and VoiceOver behaviour for free.
 *
 * Why not SwiftUI `Toggle` from @expo/ui? It renders the same UISwitch but
 * needs a SwiftUI hosting controller (`<Host>`) per instance. That adds a
 * view-controller hop for zero visual difference. Use the cheapest native path.
 */
import { Switch as RNSwitch } from 'react-native';

import { useTheme } from '@/core/theme';

import type { SwitchComponent } from './Switch.types';

export const Switch: SwitchComponent = ({ value, onValueChange, disabled, accessibilityLabel, testID }) => {
  const { colors } = useTheme();
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      // iOS convention: green "on" track is the system default. We tint with the
      // app accent, which HIG allows for brand identity (Settings uses green).
      trackColor={{ true: colors.accent, false: undefined }}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    />
  );
};
