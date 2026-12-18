// Metro resolves './Button' to Button.ios.tsx or Button.android.tsx at bundle
// time; the other platform's file is never shipped in that platform's bundle.
export { Button } from './Button';
export type { ButtonProps, ButtonVariant } from './Button.types';
