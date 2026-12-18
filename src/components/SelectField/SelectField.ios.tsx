/**
 * SelectField — iOS: SwiftUI `Picker` with `.menu` style.
 *
 * Kind: (3) native-backed (@expo/ui/swift-ui). Shows the current value in the
 * tint color with up/down chevrons; tapping opens a native UIMenu with a
 * checkmark on the selection. This is exactly what Reminders' "Priority" row
 * and Calendar's "Repeat" row use. Options are SwiftUI `Text` views; `.tag()`
 * links each to its value.
 */
import { Host, Picker, Text } from '@expo/ui/swift-ui';
import { pickerStyle, tag, tint } from '@expo/ui/swift-ui/modifiers';

import { ListRow } from '@/components/List';
import { useTheme } from '@/core/theme';

import type { SelectFieldComponent } from './SelectField.types';

export const SelectField: SelectFieldComponent = ({ label, icon, value, options, onChange }) => {
  const { colors } = useTheme();
  return (
    <ListRow
      title={label}
      icon={icon}
      trailing={
        <Host matchContents>
          <Picker
            selection={value}
            onSelectionChange={(next) => onChange(next as typeof value)}
            modifiers={[pickerStyle('menu'), tint(colors.accent)]}
          >
            {options.map((o) => (
              <Text key={o.value} modifiers={[tag(o.value)]}>
                {o.label}
              </Text>
            ))}
          </Picker>
        </Host>
      }
    />
  );
};
