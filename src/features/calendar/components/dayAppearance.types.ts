import type { TextStyle, ViewStyle } from 'react-native';

import type { ThemeColors } from '@/core/theme';

/**
 * Platform styling for a day cell, as data. Layout, a11y and logic stay
 * shared in DayCell.tsx; only this small style function differs per platform,
 * the smallest possible split.
 */
export type DayAppearance = (state: {
  selected: boolean;
  isToday: boolean;
  inMonth: boolean;
  colors: ThemeColors;
}) => { circle: ViewStyle; text: TextStyle };
