/**
 * AddTaskAction — Android: Material 3 Floating Action Button.
 *
 * Kind: (2) platform-specific RN implementation, with native pieces:
 *  - `elevation` → the view's real Android elevation (RenderNode shadow),
 *  - `android_ripple` → a RippleDrawable,
 *  - icon → Material Symbol via expo-symbols.
 *
 * Why not Compose `FloatingActionButton` from @expo/ui? Its icon slot takes a
 * Compose `Icon` with an image source; a Material Symbol has to be rasterized
 * asynchronously first (`unstable_getMaterialSymbolSourceAsync`), which gives
 * a first frame without an icon. For a static 56-dp button, an RN view with native
 * elevation and ripple is pixel-equivalent and appears on the first frame.
 *
 * M3 FAB: 56 × 56 dp, 16-dp corner radius (not a circle since M3), container
 * color from the secondary-container role, level-3 elevation (6 dp).
 * It floats above the content, 16 dp from the end and bottom edges; NativeTabs
 * already places the screen above the navigation bar.
 */
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/Icon';
import { spacing, useTheme } from '@/core/theme';

import type { AddTaskActionComponent } from './AddTaskAction.types';

export const AddTaskAction: AddTaskActionComponent = ({ onPress }) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="New task"
      android_ripple={{ color: colors.pressedOverlay }}
      style={[styles.fab, { backgroundColor: colors.accentContainer }]}
    >
      <Icon name="add" size={24} color={colors.onAccentContainer} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    overflow: 'hidden', // clips the ripple; the elevation shadow is drawn outside the outline
  },
});
