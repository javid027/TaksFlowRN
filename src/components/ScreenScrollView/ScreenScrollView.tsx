/**
 * ScreenScrollView — the scroll container every screen root uses.
 *
 * Kind: (1) RN core ScrollView (UIScrollView / android ScrollView).
 * `contentInsetAdjustmentBehavior="automatic"` makes UIKit inset content below
 * the (large-title) navigation bar and above the tab bar, and lets the large title
 * collapse on scroll. Android ignores it: the native header and tab bar there
 * are laid out *around* the screen, not over it.
 */
import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';

import { spacing } from '@/core/theme';

export function ScreenScrollView({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      // Taps on buttons/rows work while the keyboard is open (first tap isn't swallowed to dismiss it).
      keyboardShouldPersistTaps="handled"
      // Dragging the content dismisses the keyboard; on iOS it follows your finger ("interactive").
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      // iOS: UIKit adds the keyboard height to the content inset so focused fields
      // can scroll above it. Android relies on the window resizing for the IME.
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Extra bottom padding keeps the last item clear of the Android FAB (56 + 16 + 16).
  content: { padding: spacing.lg, paddingBottom: 96, gap: spacing.xl },
});
