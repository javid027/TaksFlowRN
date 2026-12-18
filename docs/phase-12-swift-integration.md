# TaskFlow · Phase 12: Swift Integration

> **Status: written, not yet compiled.** This machine is Windows: no Xcode, no Swift compiler, no simulator, and `expo prebuild --platform ios` refuses to run here. Everything Swift/iOS below is **unverified until the Mac run** (test plan at the end). What *was* verified on Windows: TypeScript (both platform passes), ESLint, the config plugins' iOS output (`expo config --type introspect`), and that Android still builds.

## A. Gap survey: what needs Swift?

| Wanted on iOS | Covered by | Swift? |
|---|---|---|
| SwiftUI controls (pickers, menus, progress, Gauge…) | `@expo/ui/swift-ui` (Phases 2–9) | No |
| Notifications, haptics, share sheet | expo-notifications / haptics / sharing | No |
| **Home Screen widget** | **`expo-widgets`** (official, SDK 58): generates the WidgetKit extension, renders TSX as SwiftUI | **No**: use it |
| **Home Screen quick actions** (long-press the icon) | nothing in Expo | **Yes** |

So Phase 12 = one Swift module (**`TaskflowIOS`**: quick actions + an AppDelegate subscriber) + the widget through `expo-widgets`.

**Correction to Phase 11.** `expo-widgets` also has an *opt-in Android* mode (`enableAndroid`), which I missed in Phase 11's survey. The Kotlin/Glance widget stays: it's built, verified, and teaches the native path. A future cleanup could move Android to `expo-widgets` too (exercise 6).

## What was built

```
modules/taskflow-ios/                         ← local Expo module (Apple only, autolinked)
  expo-module.config.json                     modules + appDelegateSubscribers
  index.ts                                    typed JS binding (+ event type)
  ios/TaskflowIOS.podspec                     pod added to the app by autolinking
  ios/TaskflowIOSModule.swift                 JS API: quick actions, pending action, event
  ios/QuickActions.swift                      payload parsing, cold/warm hand-off, AppDelegate subscriber
src/features/widgets/todayTimeline.ts         pure TS: timeline entries (when "today/overdue" changes)
src/features/widgets/todayWidget.ios.tsx      the widget's SwiftUI layout ('widget' directive)
src/features/tasks/launcherSync.ios.ts        Phase 11 no-op → real iOS sync
app.json                                      expo-widgets plugin: App Group + TodayWidget (small/medium/large)
package.json                                  + expo-widgets ~58.0.34
```

## B. React Native architecture

### 1. Swift module, same JSI path as Kotlin
`requireOptionalNativeModule('TaskflowIOS')` → JSI host object → Swift closures from the `ModuleDefinition` DSL. `AsyncFunction(...).runOnQueue(.main)` because `UIApplication.shortcutItems` is main-thread only (Kotlin's equivalent concern was Android's main looper). Arguments convert by type: a JS object → `struct ShortcutTaskRecord: Record` with `@Field`s.

### 2. AppDelegate without editing AppDelegate.swift
iOS delivers a quick action to `application(_:performActionFor:completionHandler:)`. With CNG we never touch `ios/`. Instead:
```json
// expo-module.config.json
{ "apple": { "modules": ["TaskflowIOSModule"], "appDelegateSubscribers": ["TaskflowAppDelegateSubscriber"] } }
```
`ExpoAppDelegate` forwards that call to every subscriber; I checked this in `ExpoAppDelegateSubscriberManager.swift` before relying on it. Android analogy: a `ReactActivityLifecycleListener`.

### 3. The cold-start problem (iOS-specific)
On Android a shortcut is a deep-link **intent**, so Expo Router handles it like any link. On iOS the system calls the **AppDelegate**, possibly *before* the JS bundle has loaded:
```
quick action ─► TaskflowAppDelegateSubscriber.performActionFor
                    ├─ JS module alive  → handler → sendEvent("onQuickAction") ─► router.push
                    └─ not yet (cold)   → park in QuickActions.pending
JS start ─► consumePendingQuickAction() ─► router.push          (returned once, then cleared)
```
JS maps `{ kind: 'new-task' | 'task', taskId }` to typed routes; no URL parsing.

### 4. Widget via expo-widgets: a function shipped as a string
`babel-preset-expo/build/plugins/widgets-plugin.js` replaces any function with a `'widget'` directive with its **source string**. The extension runs it in its own small JS runtime and renders the result as **SwiftUI**. Consequences, all enforced in `todayWidget.ios.tsx`:
- only `@expo/ui/swift-ui` components/modifiers + the function's own locals; no app imports, hooks or module constants
- iOS 17 needs `containerBackground(..., 'widget')`
- taps: `widgetURL('taskflow://')` for the whole widget; `Link` per row (medium/large) → `taskflow://task/<id>`, `taskflow://task/new`

### 5. Timeline instead of draw-time rules
WidgetKit shows **(date → content)** entries the app provides. `buildTodayTimeline(tasks, now)` emits an entry for now, for each timed task's due minute (it turns overdue), and for each midnight, using the app's own `selectTodayTasks` / `isOverdue` / `formatDueLabel`. **Zero date logic in the widget**, unlike Android, where Kotlin re-implements "today/overdue" at draw time. Pushed with `todayWidget.updateTimeline(entries)`, debounced 400 ms after store changes.

### 6. Data path: App Group
The app and the widget extension are different processes with different sandboxes. `expo-widgets` stores timelines in the shared **App Group** container `group.com.taskflow.app`. Introspection confirmed: the app entitlement `com.apple.security.application-groups: [group.com.taskflow.app]` and the extension `ExpoWidgetsTarget` (`com.taskflow.app.ExpoWidgetsTarget`) with the same group, registered in `extra.eas.build.experimental.ios.appExtensions` for EAS credentials.

## C/D. Comparisons

| Concern | Android (Phase 11) | iOS (Phase 12) | Flutter |
|---|---|---|---|
| Launcher shortcuts | ShortcutManagerCompat; push/evict one at a time; deep-link intents | `UIApplication.shortcutItems`: one list, replaced wholesale; AppDelegate callback | `quick_actions` plugin |
| Lifecycle hook | `OnActivityEntersBackground` in the module | `ExpoAppDelegateSubscriber` | `WidgetsBindingObserver` / plugin delegates |
| Widget UI | Kotlin Glance (composables → RemoteViews) | TSX → SwiftUI via expo-widgets | `home_widget` + native Swift/Kotlin |
| Widget data | SharedPreferences JSON | App Group, managed by expo-widgets | App Group / SharedPreferences |
| Date logic | in the widget (draw time) | in JS (timeline) | either |

## Verification done on Windows

| Check | Result |
|---|---|
| `npm run typecheck` (iOS + Android resolution passes) | pass |
| `npx eslint src modules` | pass |
| `expo prebuild --platform ios` | **not possible on Windows** (Expo skips iOS project generation) |
| `expo config --type introspect` | App Group entitlement on the app; `ExpoWidgetsTarget` extension with the same group; Info.plist `ExpoWidgetsAppGroupIdentifier` |
| Android build after adding expo-widgets | **failed**, then fixed (below) |
| Android widget after the fix (emulator) | renders; added a task → widget went 2 → 3 tasks |

**Android regression caught:** `expo-widgets` ships Android code (even with `enableAndroid: false`) that depends on **Glance 1.2.0**; our Phase 11 module pinned **1.1.1**. Gradle's error was misleading ("Problems writing to Binary store … .gradle/.tmp", which reads like a disk problem). `--stacktrace` showed the real cause: `No target component for edge 'androidx.glance:glance-appwidget-external-protobuf:1.2.0'`. Fix: align `modules/taskflow-android` to Glance 1.2.0. Lesson: a new dependency can change *another* module's resolved versions; rebuild every platform after adding one.

## G. Native vs JavaScript

| Work | Where |
|---|---|
| Choosing recent tasks, keeping their titles fresh | JS |
| Publishing quick actions, receiving taps | Swift (UIKit, AppDelegate) |
| Routing a quick action | JS (`router.push`) |
| Deciding what the widget shows and when it changes | JS (`todayTimeline.ts`) |
| Rendering the widget | WidgetKit extension: SwiftUI from @expo/ui, run by expo-widgets |

## H. Platform differences kept
Quick actions: iOS shows ≤ 4 (we use New Task + 3 recent) with SF Symbols; Android shows ~4–5 with drawables. Widget families: small (3 rows, whole-widget tap), medium (4 rows + per-row links), large (8 rows).

## I. Performance
Timeline ≤ 24 entries over 2 days, recomputed only on task changes (debounced). Quick actions: one main-thread call per change. The widget extension has its own memory budget (~30 MB): the layout uses only light SwiftUI views.

## Mac test plan (please run in order)
1. `npm install`, then `npx expo prebuild --platform ios --clean` and `npx expo run:ios`. **Expect** the build to compile the `TaskflowIOS` pod and the `ExpoWidgetsTarget` extension. *If Swift errors:* send me the first error lines (file:line).
2. **First iOS run ever:** walk the main screens: tabs, task form, calendar, statistics, settings, swipe actions (Phase 10), dark mode.
3. **Quick actions:** open two tasks, go Home, long-press the TaskFlow icon → **New Task** + those two tasks. Tap one → opens it (warm).
4. **Cold:** swipe the app away in the App Switcher, then long-press → tap a task → app launches *and* opens the task. (Dev client caveat from Phase 11: if it lands on the dev launcher, retest in a release build, Phase 14.)
5. **Widget:** long-press Home Screen → + → TaskFlow → **Today**, add small and medium. Rows should match the app's Today (open tasks only). Tap a row (medium) → task; **+** → New Task.
6. **Live:** complete a task in the app → go Home → the widget updates within a few seconds.
7. **Timeline:** create a task due in 2 minutes → wait → it turns red/overdue without opening the app.
8. **Signing:** on a physical device, App Groups and the `aps-environment` push entitlement (from expo-notifications) need a paid Apple team. The simulator needs neither.

## J. Exercises
1. **Swift TurboModule.** Re-implement `setQuickActions` as a codegen TurboModule (TS spec → Obj-C++/Swift). Compare with the Expo DSL.
2. **Interactive widget (iOS 17+).** Add a complete button to widget rows using expo-widgets' `Button target`/`onPress`. Where does the write go when the app isn't running?
3. **Lock Screen.** Add `accessoryRectangular` (next task) and `accessoryCircular` (open-task count) families.
4. **Timeline edge cases.** Unit-test `buildTodayTimeline` around a DST change and a task due at 23:59.
5. **Live Activity.** Use `createLiveActivity` to show a running "focus" timer for a task.
6. **One widget codebase.** Enable `enableAndroid` in expo-widgets and port the Today layout to `@expo/ui/jetpack-compose`. Compare with the Glance version: what do you lose and gain?
