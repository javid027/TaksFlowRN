/**
 * Day-cell appearance — iOS (Apple Calendar / UIDatePicker .inline):
 *  - selected: filled tint circle, white semibold number
 *  - today (not selected): number in tint color, semibold, no circle
 *  - outside month: tertiary gray
 */
import type { DayAppearance } from './dayAppearance.types';

export const dayAppearance: DayAppearance = ({ selected, isToday, inMonth, colors }) => {
  if (selected) return { circle: { backgroundColor: colors.accent }, text: { color: colors.onAccent, fontWeight: '600' } };
  if (isToday) return { circle: {}, text: { color: colors.accent, fontWeight: '600' } };
  return { circle: {}, text: { color: inMonth ? colors.textPrimary : colors.textSecondary, opacity: inMonth ? 1 : 0.45 } };
};
