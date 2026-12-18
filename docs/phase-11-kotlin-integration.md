# TaskFlow · Phase 11: Kotlin Integration

**Rule from the spec:** no native module just to have one. So Phase 11 started with a gap survey:

| Wanted on Android | Already covered by | Kotlin needed? |
|---|---|---|
| M3 dialog, wavy progress, sheets, pickers, switches | `@expo/ui` Compose (`AlertDialog`, `CircularWavyProgressIndicator`, …) | No: a custom view would duplicate it |
| Notifications, exact alarms, POST_NOTIFICATIONS | expo-notifications (Phase 8) | No |
| Haptics, share sheet, file system | expo-haptics / sharing / file-system | No |
| **Launcher shortcuts** (long-press the icon) | nothing in Expo | **Yes** |
| **Home-screen widget** | nothing; React Native *cannot* render one | **Yes** |

So TaskFlow gets one local Kotlin module, **`TaskflowAndroid`**, with exactly those two features.

## A. What this phase adds

- **Launcher shortcuts:** *Add a new task* (always), plus your **recently opened tasks**. Opening a task's details pushes it; completing or deleting a task removes it (copies pinned to the home screen are *disabled* with "This task was completed or deleted"); renaming updates the label.
- **"Today" widget (4×2, resizable):** today's incomplete tasks, overdue first in red, with a **+** button that opens New Task and rows that open the task. It uses Material You dynamic colors on Android 12+.

```
modules/taskflow-android/                         ← local Expo module (autolinked)
  expo-module.config.json                         platforms + Kotlin class name
  index.ts                                        typed JS binding (requireOptionalNativeModule)
  android/build.gradle                            library + compose plugin + Glance (1.2.0 since Phase 12), core-ktx
  android/src/main/AndroidManifest.xml            widget <receiver> (merged into the app)
  android/src/main/res/{xml,values,drawable}      widget metadata, strings/plurals, icons
  android/src/main/java/expo/modules/taskflowandroid/
    TaskflowAndroidModule.kt                      the JS-facing API + lifecycle hook
    shortcuts/LauncherShortcuts.kt                ShortcutManagerCompat
    widget/WidgetSnapshot.kt                      snapshot store + "today" rule
    widget/TodayWidget.kt                         Glance UI + receiver
src/features/tasks/launcherSync.{types,android,ios}.ts   store → shortcuts/widget (iOS: Phase 12)
src/app/_layout.tsx                               launcherSync.start() when the store is ready
src/app/task/[id].tsx                             launcherSync.taskOpened(task)
tsconfig.json                                     "@modules/*" path alias
```

## B. React Native architecture

### How JS calls Kotlin (New Architecture)
```
TaskflowAndroid.pushTaskShortcut({id, title})          (JS, Hermes)
   │  property on a JSI host object (expo-modules-core installs it)
   ▼  C++ → JNI
AsyncFunction("pushTaskShortcut") { task: ShortcutTask -> … }   (Kotlin, background queue)
   │  args converted by type: JS object → Record (@Field), array → List<T>
   ▼
Promise resolved back on the JS thread
```
- **Expo Modules vs TurboModules.** Both are JSI host objects on the New Architecture, with no JSON bridge. A TurboModule declares a TypeScript *spec* that **codegen** turns into C++/Java interfaces. An Expo module declares its API in the **Kotlin DSL** and is reflected at runtime, so there's no codegen step, but also nothing generates the JS types. `index.ts` is the hand-written contract; keep it in step.
- **API version.** SDK 58's own packages are moving to *Expo Modules API 2.0* (`@ExpoModule`, `@JS`), but the docs mark it beta and **SDK 59+** (`create-expo-module` rejects `--modules-api v2` on 56–58). We use the documented classic `ModuleDefinition` DSL.
- **`Function` vs `AsyncFunction` vs `Coroutine`.** `Function` runs synchronously on the JS thread (only for trivial work). `AsyncFunction` returns a Promise and runs off the JS thread. `AsyncFunction(…) Coroutine { }` gives a `suspend` body (Glance's `updateAll` is suspending). `Coroutine` is an extension function that needs its own import; the compiler caught that.
- **`requireOptionalNativeModule`** returns `null` on iOS and in a binary built before this phase, so callers degrade instead of crashing.
- **Native lifecycle:** `OnActivityEntersBackground { … }` runs in Kotlin when the user leaves the app, which is exactly when the widget becomes visible. It re-evaluates "today/overdue" with no JS involved. (Other hooks: `OnCreate`, `OnActivityEntersForeground`, `OnNewIntent`, `OnActivityResult`.)

### Why the widget reads a snapshot, not SQLite
A widget is drawn by the **launcher process** from RemoteViews, often when JS isn't running. Reading `taskflow.db` from Kotlin would mean a second SQLite engine on a WAL-mode file during expo-sqlite writes, plus coupling to the schema and migrations. Instead:
```
store change ─(debounced 400 ms)─► setWidgetTasks([...next 7 days, incomplete]) ─► SharedPreferences JSON
                                                                       └─► bump version ─► Glance recomposes
draw time (any time, no JS) ─► todayRows(snapshot, now) ─► rows
```
The widget picks *today's* rows at **draw time**, so midnight and newly overdue tasks are right even if the app isn't opened (plus `updatePeriodMillis` = 30 min, the platform minimum). The cost is one rule duplicated in Kotlin (`todayRows` mirrors `isOverdue`); both files say so.

### Shortcuts are just deep links
Each shortcut is `Intent(ACTION_VIEW, "taskflow://task/<id>")` scoped to our package. The launcher starts MainActivity and **Expo Router resolves the URL** like any link, so native code knows nothing about screens. I verified first that both `taskflow://task/new` and `taskflow:///task/new` route correctly.

## C. Android-native comparison
This *is* Android-native code. What changes versus a pure Kotlin app:

| Concern | Pure Android | TaskFlow |
|---|---|---|
| Who calls the code | ViewModel / Activity | JS via a JSI host object |
| Navigation from a shortcut/widget | `PendingIntent` to an Activity + extras | VIEW intent with a deep link → Expo Router |
| Manifest/resources | app module | library module, merged by the manifest merger |
| Widget data | Room/DataStore from the same process | JSON snapshot pushed from JS |
| Build config | `app/build.gradle` | module `build.gradle`; `android/` is generated (CNG), never edited |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| Expo module (Kotlin DSL) | Platform channel / Pigeon (codegen'd, like TurboModules) |
| `requireOptionalNativeModule` | `MissingPluginException` handling |
| Glance widget + JSON snapshot | `home_widget` plugin: same pattern (app writes SharedPreferences, widget is native) |
| Launcher shortcuts | `quick_actions` plugin |

Neither RN nor Flutter can draw a home-screen widget in its own UI toolkit. It's native everywhere.

## E/F. Key code

```kotlin
// TaskflowAndroidModule.kt
AsyncFunction("setWidgetTasks") Coroutine { tasks: List<WidgetTaskRecord> ->
  WidgetSnapshot.write(context, tasks.map { WidgetTask(it.id, it.title, it.dueAt.toLong(), it.hasDueTime, it.priority) })
  TodayWidget.updateAll(context)
}
OnActivityEntersBackground { TodayWidget.updateAllAsync(context) }
```
```kotlin
// TodayWidget.kt: the part that took two emulator rounds to get right
provideContent {
  val version by WidgetSnapshot.version.collectAsState()   // Compose state → recomposition
  val rows = todayRows(WidgetSnapshot.read(context))        // read INSIDE the composition
  GlanceTheme { TodayContent(rows) }
}
```

## Emulator verification (Android 17 / API 37, Pixel launcher)

| Check | Result |
|---|---|
| Build | Kotlin + Glance compiled after one fix (missing `Coroutine` import) |
| Manifest merge | `TodayWidgetReceiver` present in the installed package |
| Shortcut published at startup | `dumpsys shortcut`: `id=new-task` |
| Open two tasks | `task:t7`, `task:t6` published |
| Long-press the app icon | **Add a new task · Dentist appointment · Plan next sprint** + Widgets entry |
| Tap a task shortcut | Opens that task's details |
| Widget picker | "Today · 4 × 2 · Your tasks for today, with overdue ones first." |
| Place widget | Real data: "1 task · 1 overdue", Review pull request #142 in red |
| Widget **+** | Opens New Task |
| Widget row (app running) | Opens that task |
| Complete a task in the app → Home | Widget: **0 tasks · All clear for today** |

**Bugs the emulator caught:**
1. **java.time on minSdk 24.** Written first with `java.time`; caught in review: it needs core-library desugaring below API 26. Rewritten with epoch millis + `Calendar` (DST-safe calendar math) and `DateFormat` (respects 12/24 h).
2. **Stale widget, round 1.** Data was read *before* `provideContent`. A live Glance session recomposes and never re-runs `provideGlance`.
3. **Stale widget, round 2.** Reading inside the composition still didn't refresh: a SharedPreferences read isn't Compose state, so nothing invalidated it. `dumpsys`/logcat showed the update *was* delivered. Fix: a `StateFlow` version collected with `collectAsState()`.
4. **Label mismatch.** The widget said "Dec 16" where the app says "Yesterday". Aligned.

**Dev-build caveat, not our bug:** a **cold-start** deep link (widget row, shortcut, or plain `adb am start -d taskflow://task/t6`) lands in the dev client (its launcher, or Home) instead of the task, because the dev client owns the launch intent while it picks a bundle. Warm links work. Release builds have no dev launcher; **verify cold start in Phase 14.**

**Not verified:** shortcut removal/disable after completing a shortcut task (code path exists; not exercised); widget resize layouts; behavior on API 24–30 (no older emulator image).

## G. Native vs JavaScript

| Work | Where |
|---|---|
| Deciding which tasks the widget may show (next 7 days, incomplete, sorted) | JS (`launcherSync.android.ts`) |
| Today/overdue at draw time | Kotlin (`todayRows`) |
| Drawing the widget | Launcher process, from RemoteViews generated by Glance |
| Shortcut publishing/ranking/eviction | Android ShortcutManager |
| Routing a shortcut/widget tap | Android intent → MainActivity → Expo Router (JS) |

## H. Platform differences
iOS equivalents are **Home Screen quick actions** (`UIApplicationShortcutItem`) and a **WidgetKit** extension. Both are Phase 12 (Swift); `launcherSync.ios.ts` is a deliberate no-op until then. The WidgetKit version will need an *App Group* to share the snapshot: the same snapshot idea, different storage.

## I. Performance
- Store diffs are O(n) reference checks; native calls happen only on changes and are debounced for the widget.
- Widget updates cost one small JSON write; Glance diffs RemoteViews.
- `pushDynamicShortcut` is cheap and also reports usage (helps launcher/assistant ranking).

## J. Exercises
1. **TurboModule version.** Re-implement `pushTaskShortcut` as a codegen TurboModule (TS spec → `NativeTaskflowShortcutsSpec`). Compare: files, build steps, type safety, what's generated.
2. **Shortcut removal check.** Open a task (becomes a shortcut), pin it to the home screen, then complete it. What do the dynamic shortcut and the pinned one each do now?
3. **Widget action without opening the app.** Add a checkbox to widget rows using `actionRunCallback<CompleteTaskAction>()`. Where does the write go when JS isn't running, and how does the app learn about it on next launch?
4. **Generated preview.** On API 35+ use `GlanceAppWidget.providePreview` / `setWidgetPreviews` so the picker shows real UI instead of the app icon.
5. **Config plugin instead.** Move the widget receiver into a config plugin that edits the app manifest. Why is the library-manifest approach better here?
6. **Desugaring.** Turn on `coreLibraryDesugaring` and switch back to `java.time`. What does it cost in APK size and build time?
