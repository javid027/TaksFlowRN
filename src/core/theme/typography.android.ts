/**
 * Android type scale — Material 3 type roles (Roboto / system sans-serif).
 *
 * No fontFamily: RN's default on Android is the system sans-serif (Roboto or the
 * OEM font). `fontWeight: '500'` is mapped by RN to the medium weight, the same
 * as `FontWeight.Medium` in Compose. Text scales with the system font size
 * (sp semantics) via `allowFontScaling`, on by default.
 */
import type { Typography } from './types';

export const typography: Typography = {
  display: { fontSize: 28, lineHeight: 36, fontWeight: '400' }, // headlineMedium
  title: { fontSize: 22, lineHeight: 28, fontWeight: '400' }, // titleLarge
  headline: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 }, // titleMedium
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0.5 }, // bodyLarge
  callout: { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0.25 }, // bodyMedium
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0.4 }, // bodySmall
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 }, // labelLarge
};
