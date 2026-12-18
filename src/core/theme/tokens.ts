/**
 * Shared design tokens: the parts of TaskFlow's identity that are the SAME on
 * iOS and Android (brand, priority semantics, spacing rhythm).
 *
 * Kind: plain TypeScript constants. Nothing native here.
 *
 * Platform *expression* (system colors, type scale, corner radii of controls)
 * lives in `palette.<platform>.ts` and `typography.<platform>.ts`.
 *
 * Android analogy: this is your `values/colors.xml` + `dimens.xml` for brand
 * values, while the platform palettes are the `Theme.Material3.*` overlay.
 * Flutter analogy: a `ThemeExtension` holding brand colors shared by
 * `ThemeData` (Material) and `CupertinoThemeData`.
 */

export const brand = {
  /** TaskFlow indigo. Used as the static seed when dynamic color is unavailable. */
  seed: '#4F46E5',
  seedDark: '#A5B4FC',
} as const;

export type Priority = 'none' | 'low' | 'medium' | 'high';

/**
 * Priority colors are a *semantic* contract: "high" must read as urgent on both
 * platforms, so these are not taken from Material You / iOS tint. Tuned for
 * WCAG AA against both light and dark surfaces.
 */
export const priorityColors: Record<Priority, { light: string; dark: string }> = {
  none: { light: '#8E8E93', dark: '#98989F' },
  low: { light: '#2F9E44', dark: '#69DB7C' },
  medium: { light: '#E67700', dark: '#FFC078' },
  high: { light: '#E03131', dark: '#FF8787' },
};

/** 4-pt spacing grid. Both HIG (8-pt) and M3 (4/8-dp) fit on it. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export type SpacingToken = keyof typeof spacing;
