/**
 * ListRow — iOS table row.
 *
 * Kind: (2) platform-specific RN implementation.
 * HIG: 44-pt minimum height, body text, gray highlight while pressed
 * (no ripple), and a disclosure chevron when the row navigates.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Icon } from '@/components/Icon';
import { spacing, useTheme } from '@/core/theme';

import type { ListRowComponent } from './List.types';

export const ListRow: ListRowComponent = ({ title, subtitle, icon, trailing, onPress, accessibilityHint, testID }) => {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      testID={testID}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.pressedOverlay }]}
    >
      {icon ? <Icon name={icon} size={20} color={colors.accent} /> : null}
      <View style={styles.text}>
        <AppText variant="body">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
      {onPress ? <Icon name="chevronForward" size={14} color={colors.textSecondary} /> : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1, gap: spacing.xxs },
});
