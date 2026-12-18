/**
 * DateField — iOS.
 *
 * Kind: (3) native-backed third-party component: SwiftUI `DatePicker` from
 * `@expo/ui/swift-ui`, in the `.compact` style. That is the gray pill you see
 * in Calendar/Reminders: tapping it presents the system calendar (or time
 * wheel) in a popover. Presentation, gestures, haptics, locale and 12/24h are
 * all UIKit/SwiftUI's.
 *
 * `<Host>` embeds a UIHostingController's view in the Fabric tree;
 * `matchContents` makes Yoga size it to the SwiftUI view's intrinsic size.
 */
import { DatePicker, Host } from '@expo/ui/swift-ui';
import { accessibilityLabel as a11yLabel, datePickerStyle, labelsHidden, tint } from '@expo/ui/swift-ui/modifiers';

import { withLocalCalendarDay, withTimeOfDay } from '@/core/date/calendarDay';
import { useTheme } from '@/core/theme';

import type { DateFieldComponent } from './DateField.types';

export const DateField: DateFieldComponent = ({ value, onChange, mode, minimumDate, accessibilityLabel, testID }) => {
  const { colors } = useTheme();

  return (
    <Host matchContents testID={testID}>
      <DatePicker
        selection={value}
        displayedComponents={[mode === 'date' ? 'date' : 'hourAndMinute']}
        range={minimumDate && mode === 'date' ? { start: minimumDate } : undefined}
        // Merge explicitly so this field can never change the *other* component.
        onDateChange={(picked) => onChange(mode === 'date' ? withLocalCalendarDay(value, picked) : withTimeOfDay(value, picked))}
        modifiers={[datePickerStyle('compact'), labelsHidden(), tint(colors.accent), a11yLabel(accessibilityLabel)]}
      />
    </Host>
  );
};
