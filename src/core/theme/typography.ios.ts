/**
 * iOS type scale — Apple HIG text styles at the default ("Large") Dynamic Type size.
 *
 * No fontFamily: RN's default on iOS is the system font (SF Pro), and UIKit
 * switches between SF Pro Text / Display optical sizes for us.
 * `<Text>` honours the user's Dynamic Type setting through `allowFontScaling`
 * (on by default), the equivalent of UIFontMetrics scaling.
 */
import type { Typography } from './types';

export const typography: Typography = {
  display: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.4 }, // Large Title
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.26 }, // Title 2
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.43 }, // Headline
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: -0.43 }, // Body
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.23 }, // Subheadline
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: -0.08 }, // Footnote
  label: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.43 }, // Button
};
