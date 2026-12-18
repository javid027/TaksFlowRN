/**
 * Task list chrome — iOS (Reminders-like plain list).
 *  - Section headers are sticky (UITableView plain style), bold, with an
 *    opaque background so rows don't show through while pinned.
 *  - Hairline separators inset to the text column (after the checkbox),
 *    which is the UITableView default inset.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { spacing, useTheme } from '@/core/theme';

export const STICKY_SECTION_HEADERS = true;

export function SectionHeader({ title, count }: { title: string; count: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.header, { backgroundColor: colors.background }]} accessibilityRole="header">
      <AppText variant="title">{title}</AppText>
      <AppText variant="callout" tone="secondary">
        {count}
      </AppText>
    </View>
  );
}

export function ItemSeparator() {
  const { colors } = useTheme();
  return <View style={[styles.separator, { backgroundColor: colors.separator }]} />;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  // 16 (row padding) + 24 (checkbox) + 12 (gap) = text column start.
  separator: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg + 24 + spacing.md },
});
