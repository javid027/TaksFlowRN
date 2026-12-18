/**
 * QuickAddField — type a name, press Return, and the item is added.
 * Used for dashboard quick-add (tasks due today) and for new projects.
 *
 * Kind: (1) RN core `<TextInput>` = a real `UITextField` (iOS) / `EditText`
 * (Android): native cursor, selection handles, autocorrect, dictation and IME.
 *
 * Keyboard behaviour:
 *  - `returnKeyType="done"` sets the label of the keyboard's action key.
 *  - `submitBehavior="submit"` keeps the keyboard up after submitting, for rapid
 *    entry (Reminders does this). The newer replacement for `blurOnSubmit`.
 *  - The parent ScrollView uses `keyboardShouldPersistTaps="handled"`, so tapping
 *    a task row while the keyboard is open works on the first tap.
 *
 * State: the text is *UI state*, so it's `useState` here, not the store.
 */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { haptics } from '@/core/haptics/haptics';
import { spacing, useTheme } from '@/core/theme';

export interface QuickAddFieldProps {
  onSubmit: (title: string) => void;
  placeholder: string;
  accessibilityHint?: string;
}

export function QuickAddField({ onSubmit, placeholder, accessibilityHint }: QuickAddFieldProps) {
  const { colors, typography, cardRadius } = useTheme();
  const [title, setTitle] = useState('');

  const submit = () => {
    if (!title.trim()) return;
    onSubmit(title);
    haptics.success();
    setTitle('');
  };

  return (
    <View style={[styles.field, { backgroundColor: colors.surface, borderRadius: cardRadius }]}>
      <Icon name="add" size={20} color={colors.accent} />
      <TextInput
        value={title}
        onChangeText={setTitle}
        onSubmitEditing={submit}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        returnKeyType="done"
        submitBehavior="submit"
        autoCapitalize="sentences"
        accessibilityLabel={placeholder}
        accessibilityHint={accessibilityHint}
        style={[typography.body, styles.input, { color: colors.textPrimary }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 52 },
  input: { flex: 1, paddingVertical: spacing.md },
});
