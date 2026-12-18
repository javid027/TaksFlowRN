/**
 * Icon
 *
 * Kind: (3) native-backed third-party component — `SymbolView` from expo-symbols.
 *   iOS:     renders a real UIImageView with `UIImage(systemName:)` → SF Symbols,
 *            so weights, scales and multicolor rendering come from UIKit.
 *   Android: renders Material Symbols (the variable icon font Google ships) in a
 *            native view.
 *
 * Why there is NO Icon.ios.tsx / Icon.android.tsx split: the library already
 * branches natively, and our props are identical on both platforms. Splitting
 * would duplicate code for zero UX gain — rule: split only when the UX differs.
 */
import { SymbolView } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { icons, type IconName } from './icons';

export interface IconProps {
  name: IconName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<ViewStyle>;
  /** Icons are decorative by default; give a label only for standalone meaningful icons. */
  accessibilityLabel?: string;
}

export function Icon({ name, size = 22, color, style, accessibilityLabel }: IconProps) {
  return (
    <SymbolView
      name={icons[name]}
      size={size}
      tintColor={color}
      style={[{ width: size, height: size }, style]}
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
    />
  );
}
