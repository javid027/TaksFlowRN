import type { JSX } from 'react';

import type { IconName } from '@/components/Icon';

/** One icon button on the trailing side of the current screen's header. */
export interface HeaderActionProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
}

export type HeaderActionComponent = (props: HeaderActionProps) => JSX.Element;
