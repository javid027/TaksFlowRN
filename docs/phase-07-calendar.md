# TaskFlow · Phase 7: Calendar & Task Scheduling

No new dependencies.

---

## A. What this phase adds

- **Calendar tab:** month header with ‹ ›, 6×7 day grid with task indicators, the selected day's tasks, "Today" shortcut, create-on-day (+/FAB).
- **Scheduling:** `/task/new?due=YYYY-MM-DD` pre-schedules a new task; **"Move to tomorrow"** in task actions (keeps time of day; undated tasks move to tomorrow, all-day).
- **Week start preference** `calendar.weekStartsOn` (0/1) in the kv-store; UI toggle comes in Settings (Phase 8).

```
core/date/days.ts                     + dayKey / parseDayKey / startOfMonth / addMonths
features/calendar/model/monthGrid.ts  pure 42-cell grid + localized weekday labels
features/tasks/model/daySummary.ts    one-pass per-day summary → indicator
features/calendar/useCalendar.ts      view-model (UI state + derived data)
features/calendar/components/
  MonthGrid.tsx, DayCell.tsx          shared layout & a11y
  dayAppearance.ios.ts / .android.ts  platform look as a style function
components/IconButton/IconButton.tsx  shared icon button with platform press feedback
app/(tabs)/calendar/index.tsx         screen
app/task/new.tsx                      reads ?due=
```

## B. React Native architecture

### Why a custom grid
Neither `UIDatePicker(.inline)` nor Compose `DatePicker` can show per-day indicators, and those indicators are this screen's purpose. So layout is a shared RN grid, and platform identity comes from **appearance data**:

| State | iOS (Calendar.app) | Android (M3 DatePicker) |
|---|---|---|
| selected | filled tint circle, semibold | filled primary circle |
| today | tint-colored semibold number | 1-dp primary outline circle |
| other month | tertiary gray | onSurface 38% |

`dayAppearance.<os>.ts` is the smallest possible platform split: one pure function returning styles. Everything else (layout, a11y, logic) is shared.

Native pickers are still used where they fit: picking a specific date in the task form (Phase 2 `DateField`).

### State ownership
| Data | Kind | Where |
|---|---|---|
| visible month, selected day | UI state | `useState` in `useCalendar` |
| tasks | app state | Zustand store (SQLite-backed) |
| per-day summaries, day's tasks | derived | `useMemo` |
| week start | preference | kv-store (`usePreference`) |

### Rendering 42 cells efficiently
- `DayCell` is `memo`'d with primitive props and one shared `onSelect` (`useCallback`). Selecting a day re-renders **two** cells (old + new), not 42.
- `summarizeByDay` is one O(n) pass into a `Map`; each cell does an O(1) lookup instead of filtering all tasks (O(42·n)).
- `today` is memoized on the **day key**, so `useNow()`'s per-minute tick doesn't rebuild the grid.

### Route params are untrusted strings
`?due=` arrives as a string from a URL (it could come from a deep link). `parseDayKey` validates the format and rejects overflow (`2026-02-31`). Invalid → no pre-scheduling, no crash.

## C. Android-native comparison

| TaskFlow | Android |
|---|---|
| `buildMonthGrid` | `YearMonth` + `DayOfWeek` math, `LazyVerticalGrid(GridCells.Fixed(7))` |
| `dayKey` (local) | `LocalDate.toString()`. Same idea: a date without a time zone |
| `DayCell` memo + stable lambda | Stable params so the grid item skips recomposition |
| `dayAppearance.android.ts` | `DatePickerDefaults.colors()` roles |
| `?due=` route param | Nav argument `"task/new?due={due}"` with `navArgument("due") { nullable = true }` |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| Custom grid + platform look | `table_calendar` package or a `GridView`; platform look via `Theme.of(context).platform` branches |
| `dayAppearance.<os>.ts` | `CupertinoTheme` vs `ThemeData` lookups at runtime |
| `useMemo` summaries | `Provider` / `select` derived state |

## E. Files

New: listed in A. Changed: `core/date/days.ts`, `core/storage/preferences.ts` (week start), `components/Icon/icons.ts`, `features/tasks/model/index.ts`, `features/tasks/form/{taskFormSchema.ts, TaskForm.tsx}` (initial due day), `features/tasks/store/taskStore.ts` (`postponeTask`), `app/task/[id].tsx` (Move to tomorrow), `app/task/new.tsx`.

## F. Important code blocks, and what the emulator showed

**1. Local day keys, never `toISOString()`.**
```ts
dayKey(date) → `${y}-${mm}-${dd}` from LOCAL getters
```
`toISOString()` is UTC: 00:30 IST would land on the previous day. "Walk the dog" (stored `2026-12-15T18:30Z`) correctly shows on **Dec 16** in IST.

**2. Indicator precedence** (overdue > high > open > done) is decided in the model, not the cell. Color is never the only signal: each cell's TalkBack/VoiceOver label is e.g. *"Monday, December 21, 2 tasks"*.

**3. `postponeTask` uses calendar-day math** (`addDays` → `setDate`), so 9:00 stays 9:00 across a DST change.

**4. Bug found on the emulator: the selected day became a square.**

| Symptom | Cause | Fix |
|---|---|---|
| After changing selection, the selected day rendered as a square (initial selection was round) | The circle's style switched between `{}` and `{ backgroundColor }`. Adding the background *on update* lost the `borderRadius` on Android's Fabric view | The circle style always has `backgroundColor` (transparent), `borderWidth: 0`, `borderColor`; selection changes only values |

Note: Fast Refresh kept the already-broken native view, so the fix only showed after a cold start. When a visual fix "doesn't work", remount before concluding.

**Verified on Android:** indicators match data; selecting Dec 21 shows its tasks; FAB opens New Task pre-set to Mon Dec 21; saving shows "2 tasks" on Dec 21; "Move to tomorrow" moves it to Dec 22 (details: "Due Tue"); next/prev month; tapping a grayed Dec 1 from the November grid switches to December; "Today" resets; light and dark mode.

## G. Native vs JavaScript

| Work | Where |
|---|---|
| Grid math, summaries, labels (Intl) | JS (Hermes ICU) |
| Cell rendering, ripple / highlight | Native views; ripple is a RippleDrawable |
| Accessibility tree (labels, selected state) | Native (UIAccessibility / AccessibilityNodeInfo), from RN props |
| Date picking inside the task form | SwiftUI / Compose (Phase 2) |

## H. Platform differences, deliberately kept

- Selected/today/outside-month styling per platform (table in B).
- Press feedback: dim highlight (iOS) vs circular ripple (Android) for days and chevrons.
- Create-on-day action: nav-bar `+` (iOS) vs FAB (Android), same component as Home/Tasks.
- Not implemented yet: swiping between months (Phase 10, gestures) and long-press day menus.

## I. Performance notes

- Two cells re-render per selection; the grid rebuilds only on month/day/week-start change.
- `summarizeByDay` recomputes when tasks or the clock change: O(n), fine for thousands of tasks.
- No virtualization needed: 42 cells is a fixed, small tree.

## J. Exercises

1. **Week start.** Flip `calendar.weekStartsOn` to 1 via `setPreference` from a dev button. Which functions change output, and which components re-render?
2. **Swipe months (preview of Phase 10).** Sketch a horizontal `PanGesture` on the grid with Reanimated: what runs on the UI thread, and when do you call back into JS to change `month`?
3. **Multi-dot indicators.** Show up to three dots by priority. Where does the change belong (model vs cell), and how do you keep the a11y label meaningful?
4. **Validate params.** Open `taskflow://task/new?due=2026-02-31` and `?due=banana`. Trace `parseDayKey`. What does the user see?
5. **Reproduce the square bug.** Revert the stable-keys style, cold start, select another day. Then explain why switching between *values* is safer than adding/removing *keys* in a style for native views.
