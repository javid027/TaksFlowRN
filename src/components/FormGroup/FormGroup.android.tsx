/**
 * FormGroup — Android: M3 forms stack outlined fields with spacing. No
 * container surface, because each OutlinedTextField draws its own outline.
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { spacing } from '@/core/theme';

import type { FormGroupComponent } from './FormGroup.types';

export const FormGroup: FormGroupComponent = ({ title, footer, children }) => (
  <View style={styles.group}>
    {title ? (
      <AppText variant="label" tone="accent" accessibilityRole="header">
        {title}
      </AppText>
    ) : null}
    {children}
    {footer ? (
      <AppText variant="caption" tone="secondary">
        {footer}
      </AppText>
    ) : null}
  </View>
);

const styles = StyleSheet.create({ group: { gap: spacing.md } });
