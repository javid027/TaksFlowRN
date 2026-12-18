/**
 * FormGroup — iOS: an inset-grouped section; fields inside get hairline
 * separators (Settings/Reminders form look). Reuses ListSection.
 */
import { ListSection } from '@/components/List';

import type { FormGroupComponent } from './FormGroup.types';

export const FormGroup: FormGroupComponent = ({ title, footer, children }) => (
  <ListSection title={title} footer={footer}>
    {children}
  </ListSection>
);
