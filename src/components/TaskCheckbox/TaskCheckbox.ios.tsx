/**
 * TaskCheckbox — iOS: the Reminders-style completion circle.
 *
 * Kind: (2) platform-specific RN implementation. iOS has no system
 * checkbox control at all (UIKit only has UISwitch), and Apple's own apps use
 * an outlined circle that fills when done. 22-pt visual circle inside a
 * 44-pt hit target (HIG minimum).
 *
 * Why not an @expo/ui Host? This renders once per row in a long, virtualized
 * list; a SwiftUI hosting controller per row would cost far more than two Views.
 *
 * Phase 10: the circle "pops" when toggled (squash, then spring back), the
 * Reminders feel. Driven by a Reanimated shared value on the UI thread; the
 * spring respects Reduce Motion (Reanimated's default ReduceMotion.System).
 * Android needs none of this: its Compose Checkbox animates natively.
 */
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/Icon';
import { haptics } from '@/core/haptics/haptics';
import { useTheme } from '@/core/theme';

import type { TaskCheckboxComponent } from './TaskCheckbox.types';

export const TaskCheckbox: TaskCheckboxComponent = ({ checked, onToggle, label }) => {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const mounted = useRef(false);
  useEffect(() => {
    // Animate changes only, not the first render (rows mount while scrolling).
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    scale.set(withSequence(withTiming(0.7, { duration: 70 }), withSpring(1, { damping: 9, stiffness: 420 })));
  }, [checked, scale]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      onPress={() => {
        // Completing is a success moment; un-completing is just a toggle.
        if (checked) haptics.toggle(false);
        else haptics.success();
        onToggle();
      }}
      hitSlop={11}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={checked ? `Mark ${label} incomplete` : `Complete ${label}`}
      style={({ pressed }) => [styles.target, pressed && styles.pressed]}
    >
      <Animated.View style={popStyle}>
        {checked ? (
          <Icon name="complete" size={24} color={colors.accent} />
        ) : (
          <View style={[styles.circle, { borderColor: colors.textSecondary }]} />
        )}
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  target: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5 },
  pressed: { opacity: 0.5 },
});
