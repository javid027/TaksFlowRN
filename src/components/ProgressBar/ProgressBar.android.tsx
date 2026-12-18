/**
 * ProgressBar — Android: Compose M3 `LinearProgressIndicator`.
 *
 * Kind: (3) native-backed (@expo/ui/jetpack-compose). The current M3 spec
 * draws a gap between indicator and track and a stop dot at the end;
 * Compose implements that, and an RN imitation would have to re-implement it.
 */
import { View } from 'react-native';
import { Host, LinearProgressIndicator } from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';

import { useTheme } from '@/core/theme';

import type { ProgressBarComponent } from './ProgressBar.types';

export const ProgressBar: ProgressBarComponent = ({ value, accessibilityLabel }) => {
  const { scheme } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <Host matchContents={{ vertical: true }} colorScheme={scheme} style={{ width: '100%' }}>
        <LinearProgressIndicator progress={value} modifiers={[fillMaxWidth()]} />
      </Host>
    </View>
  );
};
