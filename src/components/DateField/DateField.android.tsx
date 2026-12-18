/**
 * DateField — Android (Material 3).
 *
 * Kind: mixed, and that is the point.
 *  - The trigger is a (2) platform-specific RN implementation: a Pressable
 *    "value pill" with a native ripple, showing the formatted value.
 *  - The picker is (3) native-backed: Compose `DatePickerDialog` /
 *    `TimePickerDialog` from `@expo/ui/jetpack-compose`, i.e. the real M3
 *    dialogs (calendar grid with input-mode toggle; clock dial).
 *
 * M3 pattern: a field opens a modal dialog with Cancel/OK. There is no
 * inline compact picker like iOS has. Back press dismisses (handled by Compose).
 *
 * The Compose DatePicker speaks "UTC-midnight millis" for days; see
 * core/date/calendarDay.ts for why we convert at this boundary.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DatePickerDialog, Host, TimePickerDialog } from '@expo/ui/jetpack-compose';

import { AppText } from '@/components/AppText/AppText';
import {
  formatDay,
  formatTime,
  toUtcMidnight,
  withCalendarDayFromUtc,
  withTimeOfDay,
} from '@/core/date/calendarDay';
import { spacing, useTheme } from '@/core/theme';

import type { DateFieldComponent } from './DateField.types';

export const DateField: DateFieldComponent = ({ value, onChange, mode, minimumDate, accessibilityLabel, testID }) => {
  const { colors, scheme } = useTheme();
  const [open, setOpen] = useState(false);

  const label = mode === 'date' ? formatDay(value) : formatTime(value);
  const close = () => setOpen(false);

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel}, ${label}`}
        accessibilityHint={mode === 'date' ? 'Opens date picker' : 'Opens time picker'}
        android_ripple={{ color: colors.pressedOverlay }}
        style={[styles.pill, { backgroundColor: colors.accentContainer }]}
      >
        <AppText variant="label" style={{ color: colors.onAccentContainer }}>
          {label}
        </AppText>
      </Pressable>

      {/* Mounted only while open: the dialog lives in its own Android window,
          so this Host occupies no layout space. Unmounting = dialog dismissed. */}
      {open ? (
        <Host matchContents colorScheme={scheme}>
          {mode === 'date' ? (
            <DatePickerDialog
              initialDate={toUtcMidnight(value).toISOString()}
              selectableDates={minimumDate ? { start: toUtcMidnight(minimumDate) } : undefined}
              onDateSelected={(picked) => {
                onChange(withCalendarDayFromUtc(value, picked));
                close();
              }}
              onDismissRequest={close}
            />
          ) : (
            <TimePickerDialog
              initialDate={value.toISOString()}
              onDateSelected={(picked) => {
                onChange(withTimeOfDay(value, picked));
                close();
              }}
              onDismissRequest={close}
            />
          )}
        </Host>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 8, // M3 small shape, as used by chips
    overflow: 'hidden',
  },
});
