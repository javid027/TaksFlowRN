/**
 * Switch — Android (Material 3).
 *
 * Kind: (3) native-backed third-party component: `Switch` from
 * `@expo/ui/jetpack-compose`, which renders androidx.compose.material3.Switch.
 *
 * Why not RN core `<Switch>`? On Android it renders `SwitchCompat`, the
 * AppCompat/Material 2 switch (thin track, thumb overhanging). An M3 app
 * should show the M3 switch (tall track, thumb that grows when on).
 *
 * How it works: `<Host>` creates a native ComposeView inside the Fabric tree
 * (Fabric measures it via `matchContents`); everything inside Host is a
 * Compose tree, not RN views. Props cross JSI to Kotlin and become Compose state.
 * Colors are left to Compose: the Host inherits Material You dynamic colors.
 */
import { Host, Switch as ComposeSwitch } from '@expo/ui/jetpack-compose';
import { semantics, testID as testTag } from '@expo/ui/jetpack-compose/modifiers';

import { useTheme } from '@/core/theme';

import type { SwitchComponent } from './Switch.types';

export const Switch: SwitchComponent = ({ value, onValueChange, disabled, accessibilityLabel, testID }) => {
  const { scheme } = useTheme();
  return (
    <Host matchContents colorScheme={scheme}>
      <ComposeSwitch
        value={value}
        enabled={!disabled}
        onCheckedChange={onValueChange}
        // Compose has no testID prop; the testID modifier maps to Modifier.testTag().
        modifiers={[semantics({ contentDescription: accessibilityLabel }), ...(testID ? [testTag(testID)] : [])]}
      />
    </Host>
  );
};
