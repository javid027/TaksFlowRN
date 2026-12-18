/**
 * Shared contract for the platform-split Button.
 *
 * Both Button.ios.tsx and Button.android.tsx are annotated with `ButtonComponent`,
 * so if one platform adds/removes a prop the other fails to compile.
 * Feature code imports `@/components/Button` and never knows which file it got.
 */
import type { JSX } from 'react';

import type { IconName } from '@/components/Icon';

/**
 * Variants are named by *intent*, then mapped to each platform's vocabulary:
 *  - primary   → iOS "prominent"/filled button   | M3 Filled button
 *  - secondary → iOS tinted (bezeled) button     | M3 Filled tonal button
 *  - plain     → iOS plain (borderless) button   | M3 Text button
 */
export type ButtonVariant = 'primary' | 'secondary' | 'plain';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  accessibilityHint?: string;
  testID?: string;
}

export type ButtonComponent = (props: ButtonProps) => JSX.Element;
