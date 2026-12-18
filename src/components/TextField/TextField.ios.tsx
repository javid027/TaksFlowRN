/**
 * TextField — iOS: a borderless field meant to sit inside an inset-grouped
 * section (Reminders' "Title" / "Notes", Calendar's "Title" / "Location").
 *
 * Kind: (1) RN core `<TextInput>` = UITextField (single line) or UITextView
 * (multiline). HIG forms don't draw boxes around fields; the grouped
 * section is the container and the placeholder names the field.
 */
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { priorityColors, spacing, useTheme } from '@/core/theme';

import type { TextFieldComponent } from './TextField.types';

export const TextField: TextFieldComponent = ({ label, value, onChangeText, onBlur, error, multiline, autoFocus, testID }) => {
  const { colors, typography, scheme } = useTheme();
  return (
    <View style={styles.container}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        placeholder={label}
        placeholderTextColor={colors.textSecondary}
        multiline={multiline}
        autoFocus={autoFocus}
        // Notes grow with content; title returns-to-dismiss.
        scrollEnabled={false}
        returnKeyType={multiline ? 'default' : 'done'}
        accessibilityLabel={label}
        accessibilityHint={error}
        testID={testID}
        style={[typography.body, styles.input, multiline && styles.multiline, { color: colors.textPrimary }]}
      />
      {error ? (
        <AppText variant="caption" style={{ color: priorityColors.high[scheme] }} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.xxs },
  input: { minHeight: 28, padding: 0 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
});
