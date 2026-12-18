/**
 * Chart colors: data ink only. Text, gridlines and empty cells use theme tokens.
 *
 * Why fixed hex and not the theme's PlatformColor accent? Material You picks
 * the accent from the wallpaper at runtime, so it can't be validated ahead of
 * time. Chart marks need guarantees (contrast vs the card surface, a ramp that
 * stays ordered by lightness), so they use the brand indigo, checked with the
 * dataviz validator:
 *  - bar, light #4F46E5 on #EFEDF8: lightness band, chroma, contrast ≥ 3:1 PASS
 *  - bar, dark  #8C85F2 on #1F1F25: PASS (#9C96F5 failed the band: too light)
 *  - heatmap ramp, OKLab L: light 0.85 → 0.71 → 0.59 → 0.46 (light→dark)
 *                           dark  0.35 → 0.46 → 0.59 → 0.74 (anchor flipped)
 *    monotonic, ~0.12 per step, one hue (sequential = magnitude).
 *  - empty cells: first try was the theme separator (M3 outlineVariant); on the
 *    emulator 80 grey squares out-shouted the 4 colored ones. Data ink must win.
 */
import type { ColorScheme } from '@/core/theme';

export interface ChartColors {
  bar: string;
  /** Heatmap level 0 (no activity): a translucent neutral, so it sits quietly on any surface tint. */
  empty: string;
  /** Heatmap levels 1…4. */
  ramp: readonly [string, string, string, string];
}

export const chartColors: Record<ColorScheme, ChartColors> = {
  light: { bar: '#4F46E5', empty: 'rgba(120, 120, 140, 0.16)', ramp: ['#C9C6F6', '#9C96F0', '#6E66E8', '#4338CA'] },
  dark: { bar: '#8C85F2', empty: 'rgba(255, 255, 255, 0.08)', ramp: ['#34306B', '#4D47A3', '#7069DC', '#A5A0F5'] },
};
