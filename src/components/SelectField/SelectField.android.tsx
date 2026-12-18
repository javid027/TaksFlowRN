/**
 * SelectField — Android: M3 dropdown menu anchored to a text button.
 *
 * Kind: (3) native-backed (@expo/ui/jetpack-compose): `DropdownMenu` +
 * `SelectableDropdownMenuItem`. Compose positions the popup against its anchor
 * (flips above if there's no room), applies M3 menu shape/elevation and
 * highlights the selected item. The menu dismisses on outside tap or Back.
 *
 * `expanded` is React state: Compose menus are state-hoisted, just like in
 * Kotlin (`var expanded by remember { mutableStateOf(false) }`).
 */
import { useState } from 'react';
import { DropdownMenu, Host, SelectableDropdownMenuItem, Text, TextButton } from '@expo/ui/jetpack-compose';

import { ListRow } from '@/components/List';
import { useTheme } from '@/core/theme';

import type { SelectFieldComponent } from './SelectField.types';

export const SelectField: SelectFieldComponent = ({ label, icon, value, options, onChange }) => {
  const { scheme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? '';

  return (
    <ListRow
      title={label}
      icon={icon}
      trailing={
        <Host matchContents colorScheme={scheme}>
          <DropdownMenu expanded={expanded} onDismissRequest={() => setExpanded(false)}>
            <DropdownMenu.Trigger>
              <TextButton onClick={() => setExpanded(true)}>
                <Text>{current}</Text>
              </TextButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Items>
              {options.map((o) => (
                <SelectableDropdownMenuItem
                  key={o.value}
                  selected={o.value === value}
                  onClick={() => {
                    onChange(o.value);
                    setExpanded(false);
                  }}
                >
                  {/* Compose menu items have named slots (text, leadingIcon, …),
                      mirroring DropdownMenuItem(text = { Text(…) }) in Kotlin. A bare
                      child lands in no slot and renders nothing, and TypeScript can't
                      catch it because `children` is typed as ReactNode. */}
                  <SelectableDropdownMenuItem.Text>
                    <Text>{o.label}</Text>
                  </SelectableDropdownMenuItem.Text>
                </SelectableDropdownMenuItem>
              ))}
            </DropdownMenu.Items>
          </DropdownMenu>
        </Host>
      }
    />
  );
};
