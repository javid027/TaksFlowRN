/**
 * SwipeableRow — full-swipe actions, like Mail/Reminders on iOS and Gmail on Android.
 *
 * Kind: (1) RN core Views driven by (3) native-backed libraries:
 *  - react-native-gesture-handler 3 (`usePanGesture`): the pan is recognized by
 *    a NATIVE gesture recognizer (UIPanGestureRecognizer-style handler on iOS,
 *    MotionEvent-based handler on Android), not by the JS responder system.
 *  - react-native-reanimated 4: the callbacks below are *worklets*. They run on
 *    the UI thread, so the row tracks the finger every frame even while JS is busy.
 *
 * Thread map for one swipe:
 *   touch ─► native recognizer ─► onUpdate worklet (UI thread) ─► x (shared value) ─► transform
 *                                    └─ crosses threshold ─► scheduleOnRN(haptic) (JS)
 *   release ─► onDeactivate worklet ─► spring/slide (UI) ─► scheduleOnRN(action) (JS)
 * JS is involved twice per swipe (haptic, action), never per frame.
 *
 * Shared values use `.get()` / `.set()` rather than `.value`: same behavior,
 * but React Compiler (and its lint rules) can see these are not React state
 * being mutated during render.
 *
 * Gesture arbitration: activeOffsetX = the pan claims the touch only after 14 pt
 * of horizontal travel; failOffsetY = it gives up after 10 pt vertical, so the
 * list keeps scrolling and a plain tap still reaches the row's Pressable.
 *
 * Swipe is never the ONLY way: callers must also expose the same actions as
 * accessibility actions (screen readers can't swipe a row).
 */
import { useCallback, type ReactNode } from 'react';
import { StyleSheet, View, type ColorValue, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/AppText/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { haptics } from '@/core/haptics/haptics';
import { spacing } from '@/core/theme';

export interface SwipeAction {
  label: string;
  icon: IconName;
  /** Action background; the icon and label on it are white. */
  color: string;
  onTrigger: () => void;
  /** Slide the row out before triggering: use when the row leaves the list. */
  dismisses?: boolean;
}

export interface SwipeableRowProps {
  children: ReactNode;
  /** Swipe right (from the leading edge). */
  leading?: SwipeAction;
  /** Swipe left (from the trailing edge). */
  trailing?: SwipeAction;
  /** Opaque row background, so the action color only shows where the row moved away. */
  backgroundColor: ColorValue;
}

/** Share of the row width past which releasing commits the action. */
const COMMIT = 0.35;
const SPRING = { damping: 22, stiffness: 260 } as const;

export function SwipeableRow({ children, leading, trailing, backgroundColor }: SwipeableRowProps) {
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const armed = useSharedValue(false);
  const hasLeading = leading !== undefined;
  const hasTrailing = trailing !== undefined;
  // Worklets copy what they capture to the UI thread: capture plain booleans,
  // not the action objects (their onTrigger functions only exist on the JS thread).
  const leadingDismisses = leading?.dismisses === true;
  const trailingDismisses = trailing?.dismisses === true;

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    width.set(e.nativeEvent.layout.width);
  }, [width]);

  // JS-thread side of the gesture, called from worklets via scheduleOnRN.
  const onArm = useCallback(() => haptics.selection(), []);
  const trigger = useCallback(
    (side: 'leading' | 'trailing') => {
      const action = side === 'leading' ? leading : trailing;
      if (!action) return;
      action.onTrigger();
      // If the row is still mounted after a dismissing action (it moved to
      // another section instead of leaving), bring it back without animating.
      if (action.dismisses) x.set(withDelay(400, withTiming(0, { duration: 0 })));
    },
    [leading, trailing, x],
  );

  const pan = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-10, 10],
    onUpdate: (e) => {
      'worklet';
      let next = e.translationX;
      if ((next > 0 && !hasLeading) || (next < 0 && !hasTrailing)) next = 0;
      // Past the full width the row resists (rubber band), like UIScrollView.
      const limit = width.get() * 0.8;
      if (Math.abs(next) > limit) next = Math.sign(next) * (limit + (Math.abs(next) - limit) * 0.2);
      x.set(next);

      const over = Math.abs(next) > width.get() * COMMIT;
      if (over !== armed.get()) {
        armed.set(over);
        if (over) scheduleOnRN(onArm);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const commit = armed.get() && !e.canceled;
      armed.set(false);
      if (!commit) {
        x.set(withSpring(0, SPRING));
        return;
      }
      const side = x.get() > 0 ? 'leading' : 'trailing';
      const dismisses = side === 'leading' ? leadingDismisses : trailingDismisses;
      if (dismisses) {
        const target = Math.sign(x.get()) * width.get();
        x.set(
          withTiming(target, { duration: 180 }, (finished) => {
            if (finished) scheduleOnRN(trigger, side);
          }),
        );
      } else {
        scheduleOnRN(trigger, side);
        x.set(withSpring(0, SPRING));
      }
    },
  });

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const leadingStyle = useAnimatedStyle(() => ({ opacity: x.get() > 0 ? 1 : 0 }));
  const trailingStyle = useAnimatedStyle(() => ({ opacity: x.get() < 0 ? 1 : 0 }));
  // The icon grows into place as the swipe approaches the commit point.
  const iconStyle = useAnimatedStyle(() => {
    const progress = Math.abs(x.get()) / Math.max(1, width.get() * COMMIT);
    return { transform: [{ scale: interpolate(progress, [0.3, 1], [0.6, 1], Extrapolation.CLAMP) }] };
  });

  return (
    <View style={styles.container} onLayout={onLayout}>
      {leading ? <ActionLayer action={leading} align="leading" style={leadingStyle} iconStyle={iconStyle} /> : null}
      {trailing ? <ActionLayer action={trailing} align="trailing" style={trailingStyle} iconStyle={iconStyle} /> : null}
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor }, rowStyle]}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

interface ActionLayerProps {
  action: SwipeAction;
  align: 'leading' | 'trailing';
  style: ReturnType<typeof useAnimatedStyle>;
  iconStyle: ReturnType<typeof useAnimatedStyle>;
}

function ActionLayer({ action, align, style, iconStyle }: ActionLayerProps) {
  return (
    <Animated.View
      // Decorative: the same action is offered as an accessibility action on the row.
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        StyleSheet.absoluteFill,
        styles.action,
        { backgroundColor: action.color, justifyContent: align === 'leading' ? 'flex-start' : 'flex-end' },
        style,
      ]}
    >
      <Animated.View style={[styles.actionContent, iconStyle]}>
        <Icon name={action.icon} size={22} color="#FFFFFF" />
        <AppText variant="caption" style={styles.actionLabel}>
          {action.label}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  action: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl },
  actionContent: { alignItems: 'center', gap: spacing.xxs },
  actionLabel: { color: '#FFFFFF', fontWeight: '600' },
});
