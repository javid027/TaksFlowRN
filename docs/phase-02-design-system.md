# TaskFlow · Phase 2: Design System & Platform Components

New dependency: **`@expo/ui` ~58.1.2**: real SwiftUI (`@expo/ui/swift-ui`) and Jetpack Compose (`@expo/ui/jetpack-compose`) components rendered inside the Fabric tree. Also pinned `react-dom@19.3.0` (see "Dependency note").

Open it: Home → **Developer → Design system**.

---

## A. What this phase adds

| Component | iOS | Android | Kind (iOS / Android) |
|---|---|---|---|
| `Button` *(Phase 1)* | Capsule, highlight-dim | M3 filled/tonal/text, native ripple | 2 / 2 |
| `Switch` | RN core `Switch` = real **UISwitch** | Compose **M3 Switch** via `@expo/ui` | 1 / 3 |
| `DateField` | SwiftUI **DatePicker `.compact`** (gray pill → system popover) | RN pill → Compose **DatePickerDialog / TimePickerDialog** | 3 / 2+3 |
| `ActionSheet` | RN core **ActionSheetIOS** = UIAlertController `.actionSheet` | Compose **ModalBottomSheet** + ListItems | 1 / 3 |
| `ListSection` / `ListRow` | Inset-grouped, hairline separators, chevron, gray highlight | M3 Expressive segmented group, no separators, no chevron, ripple | 2 / 2 |
| `Card` | shared | shared | 1 |
| `PriorityBadge` | shared (brand semantics) | shared | 1 |

Kinds: **1** RN core component · **2** platform-specific RN implementation · **3** native-backed third-party · **4** custom native (not needed yet).

## B. React Native architecture: how `@expo/ui` works

```
<Host>                      ← a Fabric host component (RN view), measured by Yoga
  └─ <Switch value …/>      ← NOT an RN view: a description of a Compose/SwiftUI node
```

1. `Host` is an Expo Modules **native view** (Kotlin `ComposeView` / Swift `UIHostingController.view`). Fabric creates it and gives it a frame like any other view.
2. Children of `Host` are React elements too, but their reconciler output is serialized into **props of the native host**: a tree of Compose/SwiftUI node descriptors. On the native side, Expo turns them into `@Composable` calls / SwiftUI `View`s.
3. Events (`onCheckedChange`, `onDateChange`) come back through the Expo Modules event system over **JSI** (no bridge, no JSON queue).
4. `matchContents` asks native to report the intrinsic size of the Compose/SwiftUI content to Yoga, so the RN layout can wrap it.

Consequences you must design around:
- **Two UI worlds meet only at `Host`.** You cannot put `<AppText>` inside a Compose `ListItem`; use Compose `Text`. (Escape hatch: `RNHostView` islands, which cost a nested Fabric surface each.)
- **Each `Host` is a native hosting container.** Dozens per screen (e.g. a Switch in every row of a 500-item list) is measurable overhead. That is why iOS `Switch` uses RN core `UISwitch` (no Host) and rows are RN views.
- **Theming crosses the boundary explicitly.** `Host colorScheme={scheme}` tells Compose which scheme to use; Material You dynamic color is then Compose's own `dynamicColorScheme`.

## C. Android-native comparison

| TaskFlow | Your Compose equivalent |
|---|---|
| `Switch.android.tsx` | `Switch(checked, onCheckedChange)`; literally that composable, hosted |
| `DateField.android.tsx` | `var show by remember { mutableStateOf(false) }` + `if (show) DatePickerDialog(...) { DatePicker(state) }` |
| `ActionSheet.android.tsx` | `if (visible) ModalBottomSheet(onDismissRequest) { ListItem(...) }` |
| `ListSection` segmented corners | `Modifier.clip(RoundedCornerShape(top = 20.dp, bottom = 4.dp))` per item |
| Compose `selectedDateMillis` (UTC midnight) | Same trap in pure Compose: convert with `Instant.ofEpochMilli(ms).atZone(ZoneOffset.UTC).toLocalDate()` |

The `visible` + `onDismiss` contract is Compose's **state hoisting**: the sheet never hides itself; it asks its owner to.

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| Real UISwitch / Compose Switch | `Switch.adaptive` → `CupertinoSwitch` / Material `Switch`, **both painted by Flutter's engine**, imitations of the platform look |
| SwiftUI compact DatePicker | `CupertinoDatePicker` (a wheel; Flutter has no compact pill + popover) |
| ActionSheetIOS | `CupertinoActionSheet` via `showCupertinoModalPopup`: drawn by Flutter, not UIAlertController |
| `.ios.tsx` / `.android.tsx` | Runtime `if (Platform.isIOS)` or `.adaptive`. Both branches ship in the binary |

The big difference: Flutter gets pixel-identical control on every OS by **owning the pixels**. TaskFlow gets **the OS's own controls** (accessibility, haptics, new OS styling such as iOS 26 Liquid Glass) by **delegating the pixels**. That's the trade: less control, more "native for free".

## E. Source files

```
src/core/date/calendarDay.ts                 pure date helpers (UTC-day ↔ local)
src/components/Switch/
  Switch.types.ts · Switch.ios.tsx · Switch.android.tsx · index.ts
src/components/DateField/
  DateField.types.ts · DateField.ios.tsx · DateField.android.tsx · index.ts
src/components/ActionSheet/
  ActionSheet.types.ts · ActionSheet.ios.tsx · ActionSheet.android.tsx · index.ts
src/components/List/
  List.types.ts · ListSection.ios.tsx · ListSection.android.tsx
  ListRow.ios.tsx · ListRow.android.tsx · index.ts
src/components/Card/Card.tsx
src/components/PriorityBadge/PriorityBadge.tsx
src/features/design-system/DesignSystemGallery.tsx
src/app/design-system.tsx                    route
src/app/_layout.tsx                          + design-system screen
src/app/index.tsx                            Phase-1 demo buttons → "Developer" list row
package.json                                 + @expo/ui, react-dom
```

Each file's header comment states its **Kind** and why that choice was made.

## F. Important code blocks

**1. Imperative native API → declarative component** (`ActionSheet.ios.tsx`)
```tsx
const latest = useRef({ actions, onAction, onDismiss });
latest.current = { actions, onAction, onDismiss };
useEffect(() => {
  if (!visible) return;
  ActionSheetIOS.showActionSheetWithOptions({...}, (index) => latest.current.onAction(...));
}, [visible]);
return null;
```
The effect fires only on the `visible` edge. The ref holds the *latest* callbacks so a parent re-render doesn't re-present the sheet. In Compose terms this is `LaunchedEffect(visible)` + `rememberUpdatedState(onAction)`.

**2. The UTC-day boundary** (`DateField.android.tsx` + `calendarDay.ts`)
```ts
initialDate={toUtcMidnight(value).toISOString()}            // local day → UTC midnight
onDateSelected={(picked) => onChange(withCalendarDayFromUtc(value, picked))} // read UTC parts
```
iOS doesn't need this: SwiftUI's DatePicker works with local instants, so iOS merges with local getters (`withLocalCalendarDay`).

**3. One Date, two fields.** `DateField mode="date"` changes only the calendar day; `mode="time"` changes only hour and minute. The task model (Phase 5) stores one `dueAt`, and the form binds two fields to it. No duplicated date math in screens.

**4. Contract-checked platform files.** Every split component is annotated with its `*Component` type, and `npm run typecheck` runs two passes (iOS resolution, Android resolution). The Android pass caught a real bug while building this phase: `useColorScheme()` returns `ColorSchemeName | null`, but Compose `Host` accepts only `undefined`. Fixed by passing `useTheme().scheme`.

**5. Found on the emulator, not by the compiler.**
- *Sheet rows had a different background from the sheet.* Compose `ListItem` defaults to the `surface` role; `ModalBottomSheet` paints `surfaceContainerLow`. Fix: `colors={{ containerColor: 'transparent' }}`. Same bug you'd hit in pure Compose.
- *Disabled button unreadable in dark mode.* Fading the whole button to 38% kept the accent hues. M3's disabled spec is container = onSurface @ 12%, content = onSurface @ 38%; `Button.android.tsx` now does exactly that.
- *Typecheck passes ≠ looks right.* Every visual fix above compiled before and after.

## G. Native vs JavaScript

| Piece | Runs in |
|---|---|
| UISwitch toggle animation, haptic tick | UIKit |
| Compose Switch thumb animation | Compose (Android UI thread) |
| Date popover / M3 date & time dialogs, their gestures and a11y | SwiftUI / Compose |
| ActionSheetIOS presentation | UIKit |
| ModalBottomSheet drag, scrim, predictive back | Compose |
| List rows' ripple | Android `RippleDrawable` |
| Row press highlight on iOS | JS: Pressable state → style → Fabric commit |
| Formatting dates, merging day/time, deciding what to show | JS (Hermes) |

## H. Platform differences, deliberately kept

- **Cancel:** iOS action sheets get an explicit Cancel button; M3 sheets dismiss by swipe, scrim tap or Back.
- **Destructive:** iOS uses `destructiveButtonIndex` (red, system-defined); Android uses the M3 **error** color role.
- **Disclosure:** iOS rows that navigate show a chevron; M3 rows never do.
- **Date entry:** iOS edits inline from a compact pill; Android opens a modal dialog with OK/Cancel.
- **Grouping:** iOS uses hairline separators inside one rounded group; M3 Expressive uses separate segments with 2-dp gaps.

## I. Performance notes

- **Host cost:** a `Host` is a native hosting container; keep them out of long list rows. Use them for leaf controls on forms and settings, and for modal content (sheets, dialogs).
- **Mount dialogs lazily:** `DateField.android` renders its dialog `Host` only while open, so a form with ten date fields has zero idle Compose hosts.
- **`React.memo` on `PriorityBadge`:** it will render once per task row; memo skips re-rendering when the list re-renders for unrelated reasons.
- **`Children.toArray` in ListSection:** fine for settings-sized lists (static, small). Never use this pattern for task lists; those go through `FlatList` virtualization (Phase 4).

## Dependency note

`npx expo install @expo/ui` failed with `ERESOLVE`: expo-router's web-only dependencies had pulled `react-dom@19.3.1`, which wants React 19.3.1, but SDK 58 pins React 19.3.0. Pinning `react-dom@19.3.0` (via `npx expo install react-dom`) aligns the tree. Metro never bundles react-dom into the native app.

## J. Exercises

1. **Count the hosts.** Open the gallery with the React DevTools / Layout Inspector. How many native `ComposeView`s exist on Android before and after opening the due-date dialog? Explain why.
2. **Break the timezone.** In `DateField.android.tsx`, replace `withCalendarDayFromUtc` with `withLocalCalendarDay`. Set the emulator timezone to `America/Los_Angeles` and pick a date. What do you get, and why does it work correctly in IST?
3. **Unit-test `calendarDay.ts`.** Write tests (Jest arrives in Phase 13; reason about them now) for: a negative-offset zone, a positive-offset zone, and a DST change day.
4. **SwiftUI Toggle vs UISwitch.** Replace the iOS Switch with `@expo/ui/swift-ui` `Toggle` inside a `Host`. What changes visually? What changes in the view hierarchy? Which would you ship and why?
5. **Icons in the M3 sheet.** Add leading icons to `ActionSheet.android.tsx` using Compose `Icon` and `unstable_getMaterialSymbolSourceAsync` from expo-symbols. Where do you resolve the async image source so the sheet doesn't flash?
6. **Selection vs action.** `ActionSheet` is for *actions*. For *choosing a priority*, HIG prefers a menu/picker with a checkmark. Sketch a `PriorityPicker` with SwiftUI `Picker` (menu style) on iOS and an M3 exposed dropdown menu (`ExposedDropdownMenuBox`) on Android, with the same props contract.
