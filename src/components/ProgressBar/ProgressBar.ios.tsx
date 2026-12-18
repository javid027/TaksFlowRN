/**
 * ProgressBar — iOS: SwiftUI `ProgressView(value:)` with the linear style.
 *
 * Kind: (3) native-backed (@expo/ui/swift-ui). It's the system bar: 4-pt
 * rounded track, tint fill, and its own animation when the value changes.
 * One instance per screen, so the Host cost is irrelevant here.
 */
import { View } from 'react-native';
import { Host, ProgressView } from '@expo/ui/swift-ui';
import { progressViewStyle, tint } from '@expo/ui/swift-ui/modifiers';

import { useTheme } from '@/core/theme';

import type { ProgressBarComponent } from './ProgressBar.types';

export const ProgressBar: ProgressBarComponent = ({ value, accessibilityLabel }) => {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      {/* Width comes from the RN parent; height from the SwiftUI view. */}
      <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
        <ProgressView value={value} modifiers={[progressViewStyle('linear'), tint(colors.accent)]} />
      </Host>
    </View>
  );
};
