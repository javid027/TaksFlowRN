/**
 * EmptyState — shared.
 *
 * Kind: (1) RN core components + our Icon/Button. Both platforms use the same
 * pattern (icon, short headline, one-line explanation, optional action).
 * The platform look comes from the parts: SF vs Material symbol, and the split Button.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { spacing, useTheme } from '@/core/theme';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <Icon name={icon} size={44} color={colors.textSecondary} />
      <AppText variant="headline" style={styles.center} accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="callout" tone="secondary" style={styles.center}>
        {message}
      </AppText>
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} variant="secondary" onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  center: { textAlign: 'center' },
  action: { marginTop: spacing.md, alignSelf: 'stretch' },
});
