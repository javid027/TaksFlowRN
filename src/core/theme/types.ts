import type { ColorValue, TextStyle } from 'react-native';

/**
 * The contract every platform palette must fulfil.
 *
 * Values are `ColorValue`, not `string`, because on both platforms we hand the
 * renderer *native* color references (`PlatformColor`) that are resolved on the
 * UI thread by UIKit / Android resources. JS never sees the final RGB, which is
 * why you cannot do `color + '80'` string tricks on them.
 */
export interface ThemeColors {
  /** Screen background (iOS: systemGroupedBackground, M3: surface). */
  background: ColorValue;
  /** Cards / grouped rows (iOS: secondarySystemGroupedBackground, M3: surfaceContainer). */
  surface: ColorValue;
  textPrimary: ColorValue;
  textSecondary: ColorValue;
  separator: ColorValue;
  /** Interactive accent (iOS: tint, M3: primary). */
  accent: ColorValue;
  onAccent: ColorValue;
  /** Low-emphasis filled control (iOS: tinted fill, M3: secondaryContainer). */
  accentContainer: ColorValue;
  onAccentContainer: ColorValue;
  /** Ripple color on Android, highlight overlay on iOS. */
  pressedOverlay: ColorValue;
}

export type TypographyVariant =
  | 'display'
  | 'title'
  | 'headline'
  | 'body'
  | 'callout'
  | 'caption'
  | 'label';

export type Typography = Record<TypographyVariant, TextStyle>;

export type ColorScheme = 'light' | 'dark';

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  typography: Typography;
  /** Corner radius of cards/grouped sections. iOS: 10–12, M3: 12 (medium shape). */
  cardRadius: number;
}
