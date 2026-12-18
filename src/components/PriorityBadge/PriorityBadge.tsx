/**
 * PriorityBadge — shared on both platforms.
 *
 * Kind: (1) RN core components. Priority is *brand semantics*, so it looks
 * identical everywhere: same hue per level on iOS and Android, tuned per
 * light/dark scheme. Color is never the only signal: the label is always
 * shown and announced (WCAG 1.4.1).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { priorityColors, spacing, useTheme, type Priority } from '@/core/theme';

const LABELS: Record<Priority, string> = { none: 'None', low: 'Low', medium: 'Medium', high: 'High' };

export interface PriorityBadgeProps {
  priority: Priority;
}

function PriorityBadgeImpl({ priority }: PriorityBadgeProps) {
  const { scheme } = useTheme();
  const color = priorityColors[priority][scheme];

  return (
    <View style={styles.badge} accessible accessibilityLabel={`Priority: ${LABELS[priority]}`}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="caption" style={{ color }}>
        {LABELS[priority]}
      </AppText>
    </View>
  );
}

// Rendered once per task row in long lists, so it's worth memoizing.
export const PriorityBadge = memo(PriorityBadgeImpl);

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
