/**
 * HeaderAction — Android: an M3 top-app-bar icon button (48-dp target,
 * circular state-layer ripple), injected via `headerRight`.
 * Kind: (2) RN implementation inside the native header.
 */
import { Stack } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/Icon';
import { useTheme } from '@/core/theme';

import type { HeaderActionComponent } from './HeaderAction.types';

export const HeaderAction: HeaderActionComponent = ({ icon, accessibilityLabel, onPress }) => {
  const { colors } = useTheme();
  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            android_ripple={{ color: colors.pressedOverlay, borderless: true, radius: 24 }}
            style={styles.button}
          >
            <Icon name={icon} size={24} color={colors.textPrimary} />
          </Pressable>
        ),
      }}
    />
  );
};

const styles = StyleSheet.create({ button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' } });
