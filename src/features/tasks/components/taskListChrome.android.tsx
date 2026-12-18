/**
 * Task list chrome — Android (Material 3 list).
 *  - Section headers: primary-colored titleSmall-style label, not sticky
 *    (M3 lists scroll their subheaders with the content).
 *  - No dividers between items: M3 separates list items with spacing and
 *    surface tone, not lines.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { spacing } from '@/core/theme';

export const STICKY_SECTION_HEADERS = false;

export function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <View style={styles.header} accessibilityRole="header">
      <AppText variant="label" tone="accent">
        {`${title} · ${count}`}
      </AppText>
    </View>
  );
}

export function ItemSeparator() {
  return null;
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xs },
});
