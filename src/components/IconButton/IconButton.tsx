/**
 * IconButton — a 44-pt (iOS) / 48-dp (Android) square tap target with one icon.
 *
 * Kind: (1) RN core Pressable. Shared, with the platform's own press feedback:
 * a borderless circular ripple (M3 state layer) on Android, a dim highlight on iOS.
 */
import { Platform, Pressable, StyleSheet, type ColorValue } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { useTheme } from '@/core/theme';

export interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  color?: ColorValue;
  size?: number;
  disabled?: boolean;
}

export function IconButton({ icon, accessibilityLabel, onPress, color, size = 22, disabled }: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      android_ripple={{ color: colors.pressedOverlay, borderless: true, radius: 22 }}
      style={({ pressed }) => [styles.button, Platform.OS === 'ios' && pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Icon name={icon} size={size} color={color ?? colors.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: Platform.OS === 'ios' ? 44 : 48, height: Platform.OS === 'ios' ? 44 : 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.4 },
  disabled: { opacity: 0.38 },
});
