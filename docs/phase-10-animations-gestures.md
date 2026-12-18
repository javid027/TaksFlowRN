# TaskFlow · Phase 10: Animations & Gestures

Dependencies, made **direct** with `npx expo install` (SDK 58 pins; all native, so this phase needs a **rebuild**):

| Package | Version | Role |
|---|---|---|
| `react-native-reanimated` | 4.7.1 | Animations as UI-thread worklets; layout animations |
| `react-native-worklets` | 0.13.3 | The runtime Reanimated 4 runs on: a second JS runtime on the UI thread, `scheduleOnRN` / `scheduleOnUI` |
| `react-native-gesture-handler` | ~3.3.0 | Native gesture recognizers; v3 hook API (`usePanGesture`) |

**A dependency lesson found on the way.** These three were *already* in `node_modules`, at 4.8.1 / 3.5.1 / 0.14.2. `expo-router` declares them as `"*"` peers, and npm silently installed the newest. They worked by luck, but they were **not the versions SDK 58 is tested with**, and nothing in `package.json` said so. `expo install` pinned the SDK versions as direct dependencies. I also applied two patch updates `expo-doctor` reported (`expo` 58.1.4, `expo-router` 58.1.1). `expo-doctor`: 20/20.

No Babel config needed: `babel-preset-expo` adds the worklets plugin automatically when `react-native-worklets` is installed.

---

## A. What this phase adds

| Interaction | Where | Built with |
|---|---|---|
| **Swipe right** → complete (or undo) | every task row (Home, Tasks, Calendar day list) | `SwipeableRow`: pan gesture + shared value |
| **Swipe left** → move to tomorrow (row slides out) | incomplete tasks | same |
| Haptic tick when the swipe passes the commit point | | `scheduleOnRN(haptics.selection)` |
| Rows fade in/out; rows below slide into the gap | grouped lists (`ListSection`: Home, Settings, Task details) | Reanimated layout animations |
| Completion circle "pops" | iOS checkbox | `withSequence(withTiming, withSpring)` |
| Statistics bars grow from the baseline and morph on change | Statistics | animated `height` |
| Same actions for screen readers | task rows | `accessibilityActions`: "Complete" / "Move to tomorrow" |

Not added on purpose: screen transitions (already native via `react-native-screens`), the Android checkbox (Compose animates it), and the Android/iOS back gesture (native).

```
components/SwipeableRow/SwipeableRow.tsx   new: gesture + animation building block
components/List/ListSection.{ios,android}.tsx   layout animations
components/TaskCheckbox/TaskCheckbox.ios.tsx    pop
features/tasks/components/TaskRow.tsx       swipe actions + a11y actions
features/tasks/hooks/useTaskListBindings.ts onPostpone
features/statistics/components/WeeklyBarChart.tsx  bar growth
app/_layout.tsx                             GestureHandlerRootView
```

## B. React Native architecture: the three threads

```
             JS thread (Hermes)                UI thread (main)                 
  React render, store, actions        Native gesture recognizers (RNGH)
            ▲      │                  Worklet runtime (Reanimated/Worklets)
 scheduleOnRN│      │ shared value .set()      ├─ onUpdate(e) → x.set(e.translationX)
            │      ▼                           ├─ useAnimatedStyle → translateX
            └──────────────────────────────── └─ applies props to native views directly
```
- A **worklet** is a JS function the Babel plugin copies to a *second* JS runtime living on the UI thread. `'worklet'` marks it explicitly; the gesture callbacks in `SwipeableRow` carry it.
- A **shared value** is a cell readable and writable from both runtimes. Writing one on the UI thread re-runs dependent `useAnimatedStyle` worklets and Reanimated **sets the native props directly**: no React render, no JS thread.
- **Closures are copied, not shared.** A worklet captures values *by copy* at creation. That's why `SwipeableRow` captures `leadingDismisses: boolean` and not the `leading` object (whose `onTrigger` exists only on the JS thread). JS functions are called back via `scheduleOnRN(fn, ...args)`.
- **Per swipe, JS runs twice:** the haptic at the commit point and the action on release. Every frame in between is UI-thread only. A busy JS thread (e.g., a large list re-render) can't make the row stutter.

### Gesture arbitration
`usePanGesture({ activeOffsetX: [-14, 14], failOffsetY: [-10, 10] })`:
- The pan *activates* only after 14 pt horizontal travel and *fails* after 10 pt vertical. Vertical drags go to the list's native scroll view; a tap ends before 14 pt, so the row's `Pressable` gets it.
- On activation RNGH cancels the JS responder, so a swipe never also "taps" the row.
- `GestureHandlerRootView` at the root is where RNGH installs its native orchestrator.

### Layout animations
On Fabric, Reanimated hooks into the **commit**: it sees a view's old and new frame (or its insertion/removal) and animates between them on the UI thread. `entering={FadeIn}`, `exiting={FadeOut}`, `layout={LinearTransition}`. An exiting view stays as a "ghost" until its animation finishes, even though React already removed it. `LayoutAnimationConfig skipEntering` disables entering animations for the first render, so opening a screen doesn't fade every row.

**Not on the virtualized Tasks list.** `SectionList` unmounts and remounts rows while scrolling: an `entering` animation would fire on every scroll, and exits happen inside cells the list itself removes. Reanimated's `itemLayoutAnimation` exists only for `Animated.FlatList`. Grouped lists (`ListSection`) are plain views, so animations are reliable there.

### Reduced motion
Reanimated animations default to `ReduceMotion.System`: when the OS setting is on (iOS *Reduce Motion*, Android *Remove animations*), `withTiming`/`withSpring`/layout animations jump straight to the end value. No per-call code.

## C. Android-native comparison

| TaskFlow | Android |
|---|---|
| `usePanGesture` | `View.OnTouchListener` + `ViewDragHelper`, or Compose `Modifier.draggable` / `anchoredDraggable` |
| activeOffsetX / failOffsetY | touch slop + `ViewConfiguration.scaledTouchSlop` and intercept logic |
| full-swipe row | `ItemTouchHelper.SimpleCallback` (RecyclerView) / `SwipeToDismissBox` (Compose M3) |
| shared value + `useAnimatedStyle` | `Animatable` + `graphicsLayer { translationX = … }` |
| `withSpring` | `spring(dampingRatio, stiffness)` |
| layout animations | `Modifier.animateItem()` in LazyColumn, `AnimatedVisibility` |
| reduced motion | `Settings.Global.ANIMATOR_DURATION_SCALE == 0` |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| `SwipeableRow` | `Dismissible` (or flutter_slidable) |
| UI-thread worklets | not needed: Flutter's Dart UI runs on its own thread and paints itself |
| shared value | `AnimationController` / `ValueNotifier` |
| layout animations | `AnimatedList`, `AnimatedSize`, implicit animations |
| GestureDetector | `GestureDetector` + gesture arena (same arbitration idea) |

The key difference: Flutter has one Dart isolate that owns both logic and rendering. RN separates JS (logic) from the UI thread (native views), so smooth animation means **moving the animation itself to the UI thread**. That is exactly what worklets do.

## E. Files
Listed in A. Behavior changes elsewhere: `TaskRow` takes `onPostpone` and `backgroundColor` (the row must be opaque so the action color only shows where the row moved away).

## F. Emulator verification (Android, API 37)

Rebuilt (`prebuild` + `gradlew installDebug`, 3 m 47 s) and restarted Metro with `--clear` (new library versions). The old binary running the new JS had already logged a native exception in Metro: a reminder that **native library changes always need a rebuild**, not a reload.

Gestures were driven with raw touch events (`adb shell input motionevent DOWN/MOVE/UP`) so screenshots could be taken *mid-drag*:

| Check | Result |
|---|---|
| Swipe left, mid-drag | Row follows the finger; amber **Tomorrow** layer revealed behind it |
| Release past 35% | Row slides off, then the row is removed with a fade and the rows below slide up |
| Short swipe (< 35%) | Springs back, nothing happens |
| Swipe right past 35% | Green **Done**; task completed (an overdue task then leaves Home's Today, as designed) |
| Vertical drag starting on a row | List scrolls (row moved 1330 → 767 px); the pan correctly failed |
| Plain tap on a row | Opens task details (swipe didn't steal taps) |
| Tasks tab afterwards | "Walk the dog · Tomorrow"; completed task no longer in Overdue |
| Statistics | Today's bar shows the extra completion; no Reanimated warnings in Metro |

**Bug found by the swipe test (and fixed):** "Move to tomorrow" was implemented in Phase 5 as `postponeTask(id, 1)` = *due date + 1 day*. On a task overdue since yesterday, the swipe moved it to **today**. It's now `moveToTomorrow(id)`: the date becomes tomorrow, keeping the time of day. That fixes both the swipe and the action sheet on the details screen.

**Lint finding:** React Compiler's `react-hooks/immutability` rule flagged `x.value = …` on shared values. The fix is Reanimated 4's `x.get()` / `x.set(…)` API, which means the same but can't be confused with mutating React state.

Not verified: iOS (never run); TalkBack actually announcing the row actions (the props are set, but no screen reader was driven); reduced-motion behavior; the iOS checkbox pop (iOS-only file).

## G. Native vs JavaScript

| Work | Where |
|---|---|
| Recognizing the swipe, tracking the finger | Native recognizer + UI-thread worklet |
| Row translation, icon scale, springs | UI thread (Reanimated sets native props) |
| Deciding to commit / which action | UI-thread worklet |
| Haptic + store update + SQLite write | JS thread (scheduled once per swipe) |
| Layout animation frames | UI thread, from Fabric commit diffs |
| Screen transitions, back gestures | Fully native (react-native-screens) |

## H. Platform differences
- **Swipe semantics are shared** (Mail/Reminders and Gmail both use full swipes). Colors reuse the priority semantics: green = done, amber = later.
- **Checkbox:** iOS pop is ours; Android's Compose Checkbox animates itself.
- **Accessibility:** VoiceOver exposes `accessibilityActions` in the *Actions* rotor; TalkBack in its *Actions* menu.
- **iOS not run yet.** Expect the same swipe; the iOS back-swipe from the screen edge is native and wins over our pan (it starts at the edge, ours needs 14 pt of travel).

## I. Performance notes
- Per-frame work is UI-thread only; JS can be blocked without visible jank (exercise 1 proves it).
- Animating `height` (bars) relayouts that column each frame; `transform`/`opacity` (swipe, pop, fades) don't touch layout. Prefer transforms; use layout props only where the shape demands it.
- `SwipeableRow` adds a gesture detector + 2 hidden action layers per row. That's fine for a few hundred rows; for thousands, render the action layers lazily (exercise 3).

## J. Exercises
1. **Prove the thread split.** Add a button that runs `const t = Date.now(); while (Date.now() - t < 2000) {}` on JS, then swipe a row during those 2 s. Now replace `useAnimatedStyle` with React state for `translateX`. What happens and why?
2. **Undo for delete.** Add a third, destructive "Delete" action (trailing, full swipe) with an undo snackbar that keeps the task for 4 s. Where does the pending delete live, and what happens if the app is killed during those 4 s?
3. **Lazy action layers.** Mount the action layers only once `|x| > 0` using `useAnimatedReaction` + `scheduleOnRN(setState)`. Measure mount time of 300 rows before/after.
4. **Velocity commit.** Commit the swipe also when released fast (`e.velocityX`) even before 35%, like iOS Mail. Pick a velocity threshold and justify it.
5. **Shared element.** Animate the task title from the row into the details header. What does Reanimated's shared transition API need from the navigator, and why is it harder with native stack screens?
6. **Reduced motion audit.** Turn on *Remove animations* and walk the app. Which motion still happens, and is it native or ours?
