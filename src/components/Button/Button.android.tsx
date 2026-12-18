/**
 * Button — Android implementation (Material 3).
 *
 * Kind: (2) platform-specific React Native implementation built from the RN
 * core `<Pressable>`. It is NOT a MaterialButton. The ripple, however, IS
 * native: `android_ripple` makes React Native attach a real
 * `RippleDrawable` to the underlying Android view, so the ink animation runs
 * on the UI thread with the platform's own timing (same as
 * `Modifier.clickable(indication = ripple())` in Compose).
 *
 * M3 choices:
 *  - Filled button: 40-dp height, full-pill shape, labelLarge text, 24-dp padding.
 *  - Tonal button for secondary actions, Text button for plain.
 *  - Disabled: container onSurface @ 12%, content @ 38% (approximated with opacity).
 *  - 48-dp minimum touch target via hitSlop (visual 40 dp + 4 dp top/bottom).
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Icon } from '@/components/Icon';
import { spacing, useTheme } from '@/core/theme';

import type { ButtonComponent } from './Button.types';

const HIT_SLOP = { top: 4, bottom: 4 } as const;

export const Button: ButtonComponent = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  accessibilityHint,
  testID,
}) => {
  const { colors } = useTheme();

  // M3 disabled state: container = onSurface @ 12% (same value as our pressed
  // state layer), content = onSurface @ 38%. Fading the whole button instead
  // would keep the accent hues and lose contrast in dark mode.
  const background = disabled
    ? variant === 'plain'
      ? 'transparent'
      : colors.pressedOverlay
    : variant === 'primary'
      ? colors.accent
      : variant === 'secondary'
        ? colors.accentContainer
        : 'transparent';
  const foreground = disabled
    ? colors.textPrimary
    : variant === 'primary'
      ? colors.onAccent
      : variant === 'secondary'
        ? colors.onAccentContainer
        : colors.accent;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      // Visual height is 40 dp; hitSlop extends the touch area to the 48-dp minimum.
      hitSlop={HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      android_ripple={{ color: colors.pressedOverlay }}
      // overflow: 'hidden' + borderRadius on the SAME view clips the native
      // RippleDrawable to the pill shape (via the view's outline).
      style={[
        styles.base,
        variant === 'plain' ? styles.text : styles.filled,
        { backgroundColor: background },
      ]}
    >
      <View style={[styles.content, disabled && styles.disabledContent]}>
        {icon ? <Icon name={icon} size={18} color={foreground} /> : null}
        <AppText variant="label" style={{ color: foreground }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 40,
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    paddingHorizontal: spacing.xl,
  },
  text: {
    paddingHorizontal: spacing.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  disabledContent: {
    opacity: 0.38,
  },
});
