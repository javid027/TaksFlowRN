/**
 * Day-cell appearance — Android (Material 3 DatePicker spec):
 *  - selected: filled primary circle, onPrimary number
 *  - today (not selected): 1-dp primary outline circle, primary number
 *  - outside month: onSurface at 38%
 */
import type { DayAppearance } from './dayAppearance.types';

export const dayAppearance: DayAppearance = ({ selected, isToday, inMonth, colors }) => {
  if (selected) return { circle: { backgroundColor: colors.accent }, text: { color: colors.onAccent } };
  if (isToday) return { circle: { borderWidth: 1, borderColor: colors.accent }, text: { color: colors.accent } };
  return { circle: {}, text: { color: colors.textPrimary, opacity: inMonth ? 1 : 0.38 } };
};
