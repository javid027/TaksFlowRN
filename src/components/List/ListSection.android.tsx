/**
 * ListSection — Android, Material 3 Expressive "segmented" list group
 * (the style of Android 16 Settings).
 *
 * Kind: (2) platform-specific RN implementation.
 *
 * Differs from iOS on purpose:
 *  - Header is a primary-colored titleSmall, not an uppercase gray footnote.
 *  - No hairline separators: each row is its own surface segment with a
 *    2-dp gap; the outer corners are large (20 dp) and the inner ones small (4 dp).
 * Each segment clips its child, so the row's native ripple follows the shape.
 *
 * Phase 10: segments are Reanimated views with layout animations. A row that
 * is added fades in, a removed row fades out, and the rows below slide into
 * the gap (LinearTransition): all computed and run on the UI thread from the
 * before/after layouts Fabric commits. `skipEntering` keeps the first render
 * still, so only *changes* animate, not every screen open.
 */
import { Children, isValidElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/AppText/AppText';
import { spacing, useTheme } from '@/core/theme';

import type { ListSectionComponent } from './List.types';

const OUTER = 20;
const INNER = 4;

export const ListSection: ListSectionComponent = ({ title, footer, children }) => {
  const { colors } = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  const last = rows.length - 1;

  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="label" tone="accent" style={styles.header} accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      <LayoutAnimationConfig skipEntering>
        <View style={styles.group}>
          {rows.map((row, index) => (
            <Animated.View
              key={row.key ?? index}
              entering={FadeIn.duration(220)}
              exiting={FadeOut.duration(160)}
              layout={LinearTransition.duration(220)}
              style={[
                styles.segment,
                {
                  backgroundColor: colors.surface,
                  borderTopLeftRadius: index === 0 ? OUTER : INNER,
                  borderTopRightRadius: index === 0 ? OUTER : INNER,
                  borderBottomLeftRadius: index === last ? OUTER : INNER,
                  borderBottomRightRadius: index === last ? OUTER : INNER,
                },
              ]}
            >
              {row}
            </Animated.View>
          ))}
        </View>
      </LayoutAnimationConfig>
      {footer ? (
        <AppText variant="caption" tone="secondary" style={styles.footer}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: { paddingHorizontal: spacing.lg },
  footer: { paddingHorizontal: spacing.lg },
  group: { gap: 2 },
  segment: { overflow: 'hidden' },
});
