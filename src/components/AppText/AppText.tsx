/**
 * AppText
 *
 * Kind: (1) React Native core component (`<Text>`) with theme styles applied.
 * `<Text>` is a host component: on iOS it becomes an RCTParagraphComponentView
 * (TextKit), on Android a ReactTextView (a TextView subclass with Spannables).
 * Text layout is measured natively and fed back into Yoga (the C++ flexbox engine).
 *
 * Shared (no platform split) because the *type scale* is already platform-specific
 * via `typography.<platform>.ts`; the component logic is identical.
 *
 * Note: in RN, raw strings must live inside <Text>. Unlike Compose or Flutter,
 * a <View> cannot render text directly.
 */
import { Text, type TextProps } from 'react-native';

import { useTheme, type TypographyVariant } from '@/core/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: 'primary' | 'secondary' | 'accent';
}

export function AppText({ variant = 'body', tone = 'primary', style, ...rest }: AppTextProps) {
  const { typography, colors } = useTheme();
  const color =
    tone === 'secondary' ? colors.textSecondary : tone === 'accent' ? colors.accent : colors.textPrimary;

  return <Text {...rest} style={[typography[variant], { color }, style]} />;
}
