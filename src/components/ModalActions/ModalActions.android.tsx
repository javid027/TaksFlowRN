/**
 * ModalActions — Android M3 full-screen dialog header: close (X) icon on the
 * leading edge, a text "Save" button on the trailing edge.
 *
 * Kind: (2) platform-specific RN implementation, injected into the native
 * header via `headerLeft` / `headerRight` options. The header bar itself is
 * native (react-native-screens Toolbar); only these two buttons are RN views.
 *
 * Back press = cancel. react-native-screens handles that natively: the modal
 * pops. Phase 5 adds an "unsaved changes" confirmation via usePreventRemove.
 */
import { Stack } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Icon } from '@/components/Icon';
import { spacing, useTheme } from '@/core/theme';

import type { ModalActionsComponent } from './ModalActions.types';

export const ModalActions: ModalActionsComponent = ({ onCancel, onSave, saveLabel = 'Save', canSave = true }) => {
  const { colors } = useTheme();

  return (
    <Stack.Screen
      options={{
        headerLeft: () => (
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Close"
            android_ripple={{ color: colors.pressedOverlay, borderless: true, radius: 24 }}
            style={styles.iconButton}
          >
            <Icon name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        ),
        headerRight: () => (
          <Pressable
            onPress={onSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            android_ripple={{ color: colors.pressedOverlay }}
            style={styles.textButton}
          >
            <AppText variant="label" style={{ color: colors.accent, opacity: canSave ? 1 : 0.38 }}>
              {saveLabel}
            </AppText>
          </Pressable>
        ),
      }}
    />
  );
};

const styles = StyleSheet.create({
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  textButton: { minHeight: 40, paddingHorizontal: spacing.md, justifyContent: 'center', borderRadius: 20, overflow: 'hidden' },
});
