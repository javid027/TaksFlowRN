/**
 * StatTile: one headline number. The dataviz rule: when the data's job is "a
 * single number", the right form is a figure, not a chart.
 *
 * Kind: (1) RN core. Contract: label (sentence case) · value · optional detail.
 * The wrapper is one accessibility element read as "label, value, detail", so
 * VoiceOver/TalkBack say "Current streak, 5 days, best 9" in one swipe.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Card } from '@/components/Card/Card';
import { spacing } from '@/core/theme';

export interface StatTileProps {
  label: string;
  value: string;
  detail?: string;
  /** Extra visual (a meter); its meaning must already be in label/value/detail. */
  children?: ReactNode;
}

export function StatTile({ label, value, detail, children }: StatTileProps) {
  return (
    <View style={styles.wrapper} accessible accessibilityLabel={[label, value, detail].filter(Boolean).join(', ')}>
      <Card style={styles.tile}>
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
        <AppText variant="title" style={styles.value}>
          {value}
        </AppText>
        {children}
        {detail ? (
          <AppText variant="caption" tone="secondary">
            {detail}
          </AppText>
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  tile: { flex: 1, gap: spacing.xs },
  value: { fontVariant: ['tabular-nums'] },
});
