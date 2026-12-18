/**
 * Card — shared surface container.
 *
 * Kind: (1) RN core `<View>`. No platform split: the platform difference is
 * already captured by tokens (surface color role, `cardRadius` 12 pt iOS /
 * 16 dp M3). Neither platform uses shadows for this level in its current
 * design language: iOS uses grouped background contrast, M3 uses tonal
 * surface containers instead of elevation shadows.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { spacing, useTheme } from '@/core/theme';

export interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, style }: CardProps) {
  const { colors, cardRadius } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: cardRadius }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.sm },
});
