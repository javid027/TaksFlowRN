/**
 * Learning aid: shows which runtime/renderer this build is actually on.
 * Lives in Settings → "About this build" since Phase 3.
 */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { getRuntimeInfo } from '@/core/runtime/runtimeInfo';
import { spacing, useTheme } from '@/core/theme';

function RuntimeInfoCardImpl() {
  const { colors, cardRadius } = useTheme();
  const info = useMemo(() => getRuntimeInfo(), []);

  const rows: readonly [string, string][] = [
    ['Platform', `${info.platform} (${info.osVersion})`],
    ['JS engine', info.engine],
    ['Renderer', info.renderer],
    ['Bridgeless', info.bridgeless ? 'Yes' : 'No'],
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: cardRadius }]}>
      {rows.map(([label, value], index) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}: ${value}`}
          style={[
            styles.row,
            index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
          ]}
        >
          <AppText variant="body">{label}</AppText>
          <AppText variant="body" tone="secondary">
            {value}
          </AppText>
        </View>
      ))}
    </View>
  );
}

// React.memo: the card has no props, so once rendered it never re-renders
// because of its parent. It still re-renders when useTheme() changes, since
// hooks inside a memoized component keep their own subscriptions.
export const RuntimeInfoCard = memo(RuntimeInfoCardImpl);

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: spacing.sm,
  },
});
