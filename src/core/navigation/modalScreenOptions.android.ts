/**
 * Modal presentation on Android: an M3 *full-screen dialog*. It slides up
 * from the bottom and covers everything, with a close (X) action on the
 * leading edge and a text "Save" action on the trailing edge.
 * There is no card/sheet stacking; system Back closes it.
 */
import type { NativeStackNavigationOptions } from 'expo-router';

export const modalScreenOptions: NativeStackNavigationOptions = {
  presentation: 'modal',
  animation: 'slide_from_bottom',
};
