/**
 * ListRow — Android M3 list item.
 *
 * Kind: (2) platform-specific RN implementation with a native ripple.
 * M3: 56-dp one-line / 72-dp two-line height, 24-dp leading icon in
 * onSurfaceVariant, bodyLarge headline, bodyMedium supporting text,
 * NO chevron (Material does not use disclosure indicators).
 *
 * Why not Compose `ListItem`? Our rows contain RN children (`trailing` can be
 * any RN component, e.g. DateField). Compose content can't host arbitrary
 * RN views without an RNHostView island per row, which costs more than it gives here.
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
      android_ripple={onPress ? { color: colors.pressedOverlay } : undefined}
      style={[styles.row, { minHeight: subtitle ? 72 : 56 }]}
    >
      {icon ? <Icon name={icon} size={24} color={colors.textSecondary} /> : null}
      <View style={styles.text}>
        <AppText variant="body">{title}</AppText>
        {subtitle ? (
          <AppText variant="callout" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1 },
});
