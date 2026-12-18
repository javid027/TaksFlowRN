/**
 * TaskCheckbox — Android: Material 3 checkbox.
 *
 * Kind: (2) platform-specific RN implementation that follows the M3 checkbox spec:
 * an 18-dp box with 2-dp corners and a 2-dp onSurfaceVariant outline;
 * checked = primary fill with an onPrimary check; a circular 40-dp
 * state layer (the borderless ripple) inside a 48-dp touch target.
 *
 * Why not Compose `Checkbox` from @expo/ui? Same reason as iOS: one Compose
 * host per list row is too expensive for a virtualized list. Phase 2 rule:
 * Hosts are for leaf controls in forms and modals, not for list rows.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { haptics } from '@/core/haptics/haptics';
import { useTheme } from '@/core/theme';

import type { TaskCheckboxComponent } from './TaskCheckbox.types';

export const TaskCheckbox: TaskCheckboxComponent = ({ checked, onToggle, label }) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => {
        // Completing is a success moment; un-completing is just a toggle.
        if (checked) haptics.toggle(false);
        else haptics.success();
        onToggle();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={checked ? `Mark ${label} incomplete` : `Complete ${label}`}
      android_ripple={{ color: colors.pressedOverlay, borderless: true, radius: 20 }}
      style={styles.target}
    >
      <View
        style={[
          styles.box,
          checked ? { backgroundColor: colors.accent, borderColor: colors.accent } : { borderColor: colors.textSecondary },
        ]}
      >
        {checked ? <Icon name="check" size={14} color={colors.onAccent} /> : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  target: { width: 48, height: 48, marginLeft: -15, marginVertical: -12, alignItems: 'center', justifyContent: 'center' },
  box: { width: 18, height: 18, borderRadius: 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
