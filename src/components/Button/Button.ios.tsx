/**
 * Button — iOS implementation.
 *
 * Kind: (2) platform-specific React Native implementation, built from the RN
 * core `<Pressable>` + `<View>` + `<Text>`. It is NOT a UIButton. It is a
 * JS-composed view tree styled to follow the HIG. We say so explicitly
 * because "looks native" ≠ "is native". (If we needed real UIButton
 * behaviour such as UIMenu on long-press, we would use a native-backed
 * component instead; that comes up with context menus in a later phase.)
 *
 * HIG choices:
 *  - Capsule shape, 50-pt height: prominent button style of current iOS.
 *  - Feedback is a *highlight* (dim to ~70% opacity), never a ripple.
 *  - SF Pro Semibold 17 (the Button text style) via typography.ios.ts.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Icon } from '@/components/Icon';
import { spacing, useTheme } from '@/core/theme';

import type { ButtonComponent } from './Button.types';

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

  const background =
    variant === 'primary' ? colors.accent : variant === 'secondary' ? colors.accentContainer : 'transparent';
  const foreground =
    variant === 'primary' ? colors.onAccent : variant === 'secondary' ? colors.onAccentContainer : colors.accent;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      // The style callback runs on every press-state change. It returns a new
      // style; React reconciles it and Fabric commits only the changed prop
      // (opacity) to the native view.
      style={({ pressed }) => [
        styles.base,
        variant === 'plain' ? styles.plain : styles.filled,
        { backgroundColor: background },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.content}>
        {icon ? <Icon name={icon} size={17} color={foreground} /> : null}
        <AppText variant="label" style={{ color: foreground }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  filled: {
    minHeight: 50,
    paddingHorizontal: spacing.xl,
  },
  plain: {
    minHeight: 44, // HIG minimum hit target
    paddingHorizontal: spacing.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.35,
  },
});
