/**
 * TextField — Android: Material 3 OutlinedTextField (Compose).
 *
 * Kind: (3) native-backed (@expo/ui/jetpack-compose). Floating label
 * animation, focus/error outline colors, supporting text, IME handling: all Compose.
 *
 * Teaching point: the text lives in a NATIVE state object.
 * `useNativeState(initial)` creates an `ObservableState`, an Expo SharedObject
 * owned by Kotlin. Compose edits it directly on the UI thread; JS only *observes*
 * changes via `onValueChange`. No JS round-trip per keystroke means no cursor
 * jumps or dropped characters when the JS thread is busy, a classic problem
 * with controlled RN inputs. (Compose analogy: `rememberTextFieldState()`.)
 *
 * Initialized once, like `defaultValue`: `value` seeds the native state on
 * mount and is NOT pushed back afterwards. An earlier version synced
 * `value → native` in an effect; during fast typing React re-rendered with a
 * value a few keystrokes old, and the effect overwrote newer native text
 * (dropped and reordered characters, seen on the emulator). To reset the field
 * from outside, remount it with a new `key`.
 */
import { useRef } from 'react';
import { Host, OutlinedTextField, Text, useNativeState } from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';

import { useTheme } from '@/core/theme';

import type { TextFieldComponent } from './TextField.types';

export const TextField: TextFieldComponent = ({ label, value, onChangeText, onBlur, error, multiline, autoFocus }) => {
  const { scheme } = useTheme();
  const text = useNativeState(value);
  // Compose reports focus=false once on mount. Treat only a focused → unfocused
  // transition as a blur, or React Hook Form ("onTouched") would validate an
  // untouched field and show an error before the user has typed anything.
  const wasFocused = useRef(false);

  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme} style={{ width: '100%' }}>
      <OutlinedTextField
        value={text}
        onValueChange={onChangeText}
        onFocusChanged={(focused) => {
          if (wasFocused.current && !focused) onBlur?.();
          wasFocused.current = focused;
        }}
        isError={Boolean(error)}
        singleLine={!multiline}
        minLines={multiline ? 3 : 1}
        autoFocus={autoFocus}
        modifiers={[fillMaxWidth()]}
      >
        <OutlinedTextField.Label>
          <Text>{label}</Text>
        </OutlinedTextField.Label>
        {error ? (
          <OutlinedTextField.SupportingText>
            <Text>{error}</Text>
          </OutlinedTextField.SupportingText>
        ) : null}
      </OutlinedTextField>
    </Host>
  );
};
