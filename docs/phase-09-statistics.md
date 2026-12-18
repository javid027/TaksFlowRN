# TaskFlow · Phase 9: Statistics

**No new dependencies, no native rebuild.** I installed `react-native-svg` for the charts, then removed it: every mark here is a rectangle, and a `<View>` draws rounded rectangles natively. SVG earns its place for *paths* (lines, arcs, curves), which Phase 9 doesn't need. Fewer native modules = smaller app, faster builds, nothing to keep SDK-compatible.

---

## A. What this phase adds

| Question the user asks | Form on screen | Why that form |
|---|---|---|
| "How am I doing?" | **Stat tiles**: completion rate (+ meter), current / best streak | A single number's best chart is the number |
| "How was this week?" | **Bar chart**, last 7 days, + delta vs the previous 7 | Compare magnitudes across a few categories |
| "Am I consistent?" | **Activity heatmap**, 20 weeks × 7 days | Magnitude on a grid → sequential color |
| "What's left?" | Completed / Pending / Overdue tiles | Plain counts |

```
features/statistics/
  model/statistics.ts          pure: completionsByDay, totals, completionRate7d,
                               lastSevenDays, compareWeeks, streaks, activityHeatmap
  useStatistics.ts             view-model: memoized derivations + selection state
  components/chartColors.ts    validated chart colors (light + dark)
  components/WeeklyBarChart.tsx
  components/ActivityHeatmap.tsx
  components/StatTile.tsx
  dev/sampleHistory.ts         DEV: deterministic completed-task history
app/(tabs)/statistics/index.tsx  composition only
```
Also: `taskActions.upsertTasks()` (insert-or-replace, one transaction) and a **Settings → Developer → Add sample history** row (`__DEV__` only).

### Definitions (stated once, in the model)
- **Completed on day D** = `completedAt` falls on local day D (when you *did* it, not when it was due).
- **Completion rate** = tasks *due* in the last 7 days up to now, share completed. `null` (shown as "—") when nothing was due, not a misleading 0%.
- **Current streak** = consecutive days with ≥ 1 completion ending today, or yesterday if nothing is done yet today, so a streak isn't "broken" at 9 a.m.

## B. React Native architecture

```
taskStore.tasks ─┐
week-start pref ─┼─► useStatistics() ──useMemo──► numbers/arrays ──► dumb components
useNow() (day) ──┘          └─ useState: selected bar / cell
```
- **Model is pure TS** (`(tasks, now) → data`), so Phase 13 can unit-test it without rendering.
- **Keyed on the day, not the minute.** `useNow()` ticks each minute; the heatmap/bars/streak only rebuild when the date or the tasks change. `totals` and the rate take the minute-precise `now` because "overdue" and "due up to now" move during the day.
- **Charts are Views.** A bar = `View` with `borderTopLeft/RightRadius: 4`, height = `count / max × plotHeight`. A heatmap cell = `View` with `aspectRatio: 1` inside `flex: 1` columns: sizes follow the card width with **no `onLayout` measuring pass** (no first-frame jump).
- **Memoized leaves.** `Column` and `Cell` are `memo`; `onSelect` callbacks are stable (`useCallback`), so tapping one cell re-renders the cells whose `selected` prop changed, not all 140.

### Dataviz method applied (not taste)
- **Colors validated by script.** Bar `#4F46E5` on the light card: PASS. Dark: `#9C96F5` **FAILED** the lightness band (too bright), stepped to `#8C85F2`: PASS.
- **Heatmap ramp:** one hue, OKLab lightness monotonic (light 0.85 → 0.46, dark *flipped* 0.35 → 0.74), plus a "Less … More" legend because it's magnitude.
- **Fixed hex, not Material You.** The dynamic accent comes from the wallpaper at runtime and can't be validated in advance; chart ink needs guarantees. Text stays in theme tokens, so it is never data-colored.
- **Mark specs:** bars ≤ 24 dp, 4 dp rounded data end, square at the baseline. One hairline baseline, no gridlines. Only the *selected* bar gets a number.
- **Mobile "hover" = tap.** Every bar and cell is pressable with a detail line underneath ("Tuesday, Dec 15 · 5 tasks completed"). The hit target is the full column height, so even a zero-day can be selected.

## C. Android-native comparison

| TaskFlow | Android (Compose) |
|---|---|
| `View` bars | `Canvas { drawRoundRect() }` or `Box(Modifier.height(h).background(shape=RoundedCornerShape(topStart=4.dp, topEnd=4.dp)))` |
| `aspectRatio: 1` cells in `flex: 1` columns | `Modifier.weight(1f).aspectRatio(1f)` |
| `useMemo` derivations | `remember(tasks, day) { … }` / `derivedStateOf` in a ViewModel |
| `memo(Cell)` | Compose skipping (stable params) |
| `accessibilityLabel` on a grouped tile | `Modifier.semantics(mergeDescendants = true) { contentDescription = … }` |
| `importantForAccessibility="no-hide-descendants"` | `Modifier.clearAndSetSemantics {}` |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| View-based bars/cells | `Container`s in `Row`/`Column`, or a `CustomPainter` |
| `aspectRatio` | `AspectRatio` widget |
| `useMemo` | values computed in a `ChangeNotifier`/Riverpod provider |
| grouped a11y | `MergeSemantics` / `ExcludeSemantics` |
| fl_chart-style library | deliberately **not** used here |

## E. Files
New: listed in A. Changed: `app/(tabs)/statistics/index.tsx` (placeholder → screen), `app/(tabs)/settings/index.tsx` (dev row), `features/tasks/store/taskStore.ts` (`upsertTasks`).

## F. What the emulator verified, and what it caught

Verified on Android (API 37):
- **Real data first, before seeding:** 57% (4 of 7 due), 3-day streak, bars Tue/Wed/Thu, "▲ 4 more than the previous 7 days".
- **Seeded history:** 86% (18 of 21), streak 10 / best 10, heatmap fully populated. Re-running the seeder replaces rows (stable ids), no duplicates.
- **Tap a bar:** "Tuesday, Dec 15 · 5 tasks completed", value label moves to that bar. **Tap a cell:** "Wednesday, Dec 16 · 7 tasks completed", ring on the cell. That matches the bar for the same day.
- **Dark mode:** bars and the *flipped* ramp read correctly on the dark card.
- **TalkBack tree:** tiles read as one element ("Current streak, 10 days, Best 10 days"); each bar is a button ("Today, Thursday, December 17: 1 task completed"). The heatmap is one image with a summary: "Last 20 weeks: 284 tasks completed on 98 of 138 days. Busiest day December 16 with 7."

Bugs found and fixed:

| Symptom | Cause | Fix |
|---|---|---|
| Heatmap: grey squares out-shouted the colored ones | Empty cells used the theme `separator` (M3 outlineVariant) | Translucent neutral, so data ink wins |
| Heatmap ~60 dp cells, grid filled the screen | 12 weeks spread across full width | 20 weeks (~40 dp cells) |
| Empty band under the heatmap's last row | Row-label line height + Android font padding sized the grid taller than 7 cells | Label slots `flexBasis: 0` + absolutely positioned text; cells size the grid |
| TalkBack read "Completion rate" twice | The meter has its own label inside the grouped tile | Meter hidden from a11y (`no-hide-descendants`); checked with `uiautomator dump --compressed` (the a11y-important tree) |

## G. Native vs JavaScript

| Work | Where |
|---|---|
| All statistics math | JS (pure, O(n) over tasks, Map by day key) |
| Drawing bars/cells | Native views (Fabric shadow tree → Yoga layout → UIView / android.view.View) |
| Completion meter | SwiftUI `ProgressView` / Compose `LinearProgressIndicator` (Phase 2 component) |
| Haptic on selection | Native (Phase 8 haptics) |

## H. Platform differences

- Same charts on both platforms on purpose: data ink is brand, not platform chrome. Neither HIG nor M3 prescribes a chart look.
- The meter in the rate tile is native per platform (SwiftUI vs Compose).
- Accessibility props: `accessibilityElementsHidden` (iOS) + `importantForAccessibility` (Android) are both set where content is hidden.
- **iOS not run yet.** Expect: VoiceOver groups the tiles the same way, and the iOS meter uses `tint(accent)`.

## I. Performance notes
- One pass over tasks builds `completionsByDay`; every other stat reads that Map (O(days)).
- 140 cells + 7 bars = ~170 Views: trivial for Fabric; `memo` keeps taps to ~2 re-rendered cells.
- No measuring (`onLayout`), no animation libraries, no SVG layer.

## J. Exercises
1. **Unit-test the model.** Write cases for `streaks`: empty, gap yesterday, completion only today, DST-boundary week. (Phase 13 adds Jest; sketch them now.)
2. **Weekly target line.** Add a dashed 1.5 dp reference line for a "daily goal" preference: name + number at its end, and in the bar's a11y label.
3. **Animate bars.** In Phase 10 animate bar heights on the UI thread with Reanimated. Why must the *height* be a shared value rather than React state?
4. **Locale week labels.** Show the heatmap's month labels above the first week of each month, honouring the week-start preference.
5. **Swap to SVG.** Rebuild `WeeklyBarChart` with `react-native-svg` paths. Compare install size and render cost, and say when SVG wins (hint: a line or ring chart).
6. **Project breakdown.** Add "completed by project" as a horizontal bar list. Pick categorical colors from the project palette and run them through the validator. What happens with 5+ projects?
