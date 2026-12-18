/**
 * ListSection — iOS "inset grouped" section (Settings, Reminders details).
 *
 * Kind: (2) platform-specific RN implementation (View + Text).
 * Why not SwiftUI `List`/`Form` from @expo/ui? A SwiftUI List is its own
 * scroll view. Embedding it inside our RN ScrollView means nested scrolling and
 * manual height sizing. For static rows, composing RN views that follow
 * the HIG metrics is simpler and fully native in behaviour (rows are UIViews).
 *
 * HIG metrics: uppercase footnote header, rounded group, hairline separators
 * inset from the leading edge, footnote footer.
 *
 * Phase 10: each row (with its separator) is a Reanimated view with layout
 * animations, like UITableView's insert/delete row animations: fade in/out,
 * the rows below slide. `skipEntering` = no animation on first render.
 */
import { Children, isValidElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/AppText/AppText';
import { spacing, useTheme } from '@/core/theme';

import type { ListSectionComponent } from './List.types';

export const ListSection: ListSectionComponent = ({ title, footer, children }) => {
  const { colors, cardRadius } = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="caption" tone="secondary" style={styles.header} accessibilityRole="header">
          {title.toUpperCase()}
        </AppText>
      ) : null}
      <LayoutAnimationConfig skipEntering>
        <View style={[styles.group, { backgroundColor: colors.surface, borderRadius: cardRadius }]}>
          {rows.map((row, index) => (
            <Animated.View
              key={row.key ?? index}
              entering={FadeIn.duration(220)}
              exiting={FadeOut.duration(160)}
              layout={LinearTransition.duration(220)}
            >
              {index > 0 ? <View style={[styles.separator, { backgroundColor: colors.separator }]} /> : null}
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
  section: { gap: spacing.xs + 2 },
  header: { paddingHorizontal: spacing.lg },
  footer: { paddingHorizontal: spacing.lg },
  group: { overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg },
});
