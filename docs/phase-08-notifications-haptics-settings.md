# TaskFlow · Phase 8: Notifications, Haptics & Settings

New dependencies (installed with `npx expo install`, SDK 58 versions; **all include native code**, so they need a rebuild):

| Package | What / why | Native |
|---|---|---|
| `expo-notifications` ~58.1.12 | Local, on-device reminders (no push, no server) | UNUserNotificationCenter / NotificationManager + AlarmManager |
| `expo-haptics` ~58.0.8 | Semantic haptic feedback | UIFeedbackGenerator / `View.performHapticFeedback` |
| `expo-file-system` ~58.0.18 | Write the export file (new `File`/`Paths` API) | JSI file handles |
| `expo-sharing` ~58.0.24 | Native share sheet | UIActivityViewController / ACTION_SEND + FileProvider |

Also new: **ESLint** (`eslint-config-expo`, flat config), as `AGENTS.md` requires lint + typecheck before calling work done.

---

## A. What this phase adds

**Settings screen** (Phase 8 scope): Theme (System/Light/Dark), Task reminders (+ Android "Precise reminder timing"), Haptics, Week starts on, Export data, Version; developer tools only in `__DEV__` builds.

```
core/theme/themePreference.ts            Appearance.setColorScheme bridge
core/haptics/haptics.{types,ios,android}.ts   semantic haptics per platform
core/notifications/notificationService.ts     handler, Android channel, permissions, exact alarms
features/tasks/model/reminders.ts        pure "when does it fire" + stable notification id
features/tasks/reminderSync.ts           store → OS notifications (diff + reconcile), contextual permission
features/tasks/useReminderRouting.ts     tap → open task (warm + cold start)
features/settings/{exportData.ts, useNotificationStatus.ts}
app/(tabs)/settings/index.tsx            the screen
eslint.config.js                         lint config (platform-aware resolver)
```

## B. React Native architecture

### Theme override is native, not just JS
`Appearance.setColorScheme('dark' | 'light' | 'auto')` overrides the scheme in the **native** layer: `overrideUserInterfaceStyle` on iOS, `AppCompatDelegate.setDefaultNightMode` on Android. `useColorScheme()` then reports the override, so every screen, PlatformColor, Compose host and the system bars follow with no extra code. The saved choice is applied at **module load** of the root layout via a synchronous kv-store read, *before the first frame*: no light flash on a Dark cold start.

### Reminders: store → OS, decoupled
```
taskStore (Zustand) ──subscribe──► reminderSync ──► expo-notifications ──► AlarmManager / UNCalendarTrigger
         prev.tasks vs next.tasks: changed refs → reschedule, removed ids → cancel
startup / toggle ──► reconcileReminders(): cancel all, schedule nearest 50 (iOS caps pending at 64)
tap ──► addNotificationResponseReceivedListener (warm) / getLastNotificationResponseAsync (cold) ──► router.push
```
The store knows nothing about notifications. Because tasks are updated immutably, "changed" is a reference check (`prev !== next`).

### Permissions, the right way
- **Never at launch.** Asked in context: when turning on reminders in Settings, or right after saving a task *with* a reminder.
- States: `granted` / `undetermined` / `denied` (can ask again) / `blocked` → the row offers **system Settings** (`Linking.openSettings`).
- Settings re-reads permission on **AppState → active**, because the user can change it outside the app.
- **Android 12+ exact alarms:** without `SCHEDULE_EXACT_ALARM`, reminders may arrive minutes late. Android 14 denies it by default; the Android-only row opens the system "Alarms & reminders" page.

### Haptics: semantic, platform-native
App code calls `haptics.success() / toggle(on) / selection() / warning()`. iOS maps them to UIFeedbackGenerator types; Android to `HapticFeedbackConstants` (CONFIRM, TOGGLE_ON/OFF, SEGMENT_TICK, REJECT) via `performAndroidHapticsAsync`. Those respect the system touch-feedback setting and need no VIBRATE permission (Expo discourages the raw Vibrator path on Android). The preference is read at fire time.

## C. Android-native comparison

| TaskFlow | Android |
|---|---|
| `Appearance.setColorScheme` | `AppCompatDelegate.setDefaultNightMode()` |
| `setNotificationChannelAsync('reminders', HIGH)` | `NotificationChannel(id, name, IMPORTANCE_HIGH)` |
| DATE trigger | `AlarmManager.setExactAndAllowWhileIdle` → receiver posts the notification |
| `requestPermissionsAsync` | `ActivityResultContracts.RequestPermission(POST_NOTIFICATIONS)` |
| `requestExactAlarmPermissionsAsync` | `Intent(ACTION_REQUEST_SCHEDULE_EXACT_ALARM)` |
| Tap routing (warm/cold) | `onNewIntent` / `onCreate` PendingIntent extras |
| `haptics.success()` | `view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)` |
| `exportAndShare` | `FileProvider.getUriForFile` + `Intent.createChooser(ACTION_SEND)` |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| expo-notifications | flutter_local_notifications (+ timezone package for zoned schedules) |
| Appearance override | `MaterialApp(themeMode:)`, Flutter-only, system dialogs keep the OS scheme |
| expo-haptics | `HapticFeedback.lightImpact()` etc. (fewer semantic types on Android) |
| expo-sharing / file-system | share_plus / path_provider |

## E. Files

New: listed in A. Changed: `core/storage/preferences.ts` (+theme, haptics, notifications), `app/_layout.tsx` (theme at load, reminder routing), `features/tasks/form/TaskForm.tsx` (haptics, contextual permission), `TaskCheckbox.{ios,android}.tsx`, `QuickAddField.tsx`, `useCalendar.ts`, `app/task/[id].tsx`, `app/projects.tsx` (haptics), `features/tasks/model/{index.ts, daySummary.ts}`, `components/ActionSheet/ActionSheet.ios.tsx` (`useEffectEvent`), `app.json` (notifications plugin, `SCHEDULE_EXACT_ALARM`), many files via `eslint --fix` (`ReadonlyArray<T>` → `readonly T[]`).

## F. What the emulator verified, and what it caught

Verified on Android 17 (API 37):
- Merged manifest: `POST_NOTIFICATIONS` (from the library), `RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`, `VIBRATE`.
- Settings shows "Permission needed" → toggling reminders shows the **system notification dialog** → granted → "On".
- Android-only "Precise reminder timing" row → system *Alarms & reminders* page → allowed → row disappears on return (AppState refresh).
- New task due 2:25 PM, reminder "At time of task" → `dumpsys alarm`: `RTC_WAKEUP origWhen=2026-12-17 14:25:00 window=0 exactAllowReason=permission` (exact), plus "Call Mom" Dec 23 18:45 from reconcile.
- **Fired at 14:25:00**: channel `reminders`, importance HIGH, color `#4F46E5`, title "Ping test", text "Due Today, 2:25 PM". Tapping it opened the task.
- Theme → Dark while the system is light: whole app incl. Compose controls and nav bar flips; **cold start stays dark** with no flash.
- Week start → Monday: calendar re-labels `M T W T F S S`.
- Export → native share sheet "Sharing 1 file: taskflow-export-2026-12-17.json"; file content validated (format, schemaVersion 1, 4 projects, 15 tasks).

Bugs found and fixed:

| Symptom | Cause | Fix |
|---|---|---|
| After Fast Refresh, the app re-opened a task tapped minutes earlier | The OS keeps the *last* notification response; I only cleared it on the cold path | Clear on every handled response; cold check once per JS runtime |
| Calendar: red "2:25 PM" label above a blue day dot | `summarizeByDay` only treated *earlier days* as overdue | Use the shared `isOverdue` rule |
| 19 lint errors on first `expo lint` | (a) resolver didn't know `.ios/.android` for `@/` aliases, (b) `import/namespace` can't follow `export *` enums, (c) real React-Compiler-rule violations | (a) TS resolver gets Expo's platform extensions, (b) off for TS (tsc checks it), (c) fixed in code (below) |

**The React rule fixes are worth studying:**
- `ActionSheet.ios`: writing `ref.current` *during render* (the old "latest ref" pattern) → replaced with **`useEffectEvent`** (React 19.2+), the official way to read latest props from an effect without re-running it.
- `useNotificationStatus`: a `setState` reachable synchronously from an effect → restructured to set state only in the async OS callback (subscribe shape).
- `useMemo(fn)` → `useMemo(() => fn())`; `'` in JSX → `’`.

Dev-environment notes (not app bugs): Metro had exited overnight (restarted it); the emulator's window manager stalled once after a fast force-stop + relaunch (rebooted it); the dev client's floating gear can sit on top of controls.

## G. Native vs JavaScript

| Work | Where |
|---|---|
| Delivering the reminder at the right time, even if the app is killed | OS (AlarmManager / UNUserNotificationCenter) |
| Showing it, sound, heads-up, channel policy | OS |
| Deciding *what* to schedule (time, title, cap of 50) | JS (`reminders.ts`, `reminderSync.ts`) |
| Theme override | Native (window / AppCompat), triggered from JS |
| Haptic waveform | Taptic Engine / OEM-tuned vibrator effects |
| File write, share sheet | Native (JSI file handle, activity/intent) |

## H. Platform differences, deliberately kept

- **Exact timing:** Android-only Settings row (iOS calendar triggers are always on time).
- **Haptics:** UIFeedbackGenerator types vs Android semantic constants.
- **Permission denial recovery:** both open system Settings; iOS also supports *provisional* (quiet) authorization, counted as allowed.
- **Share sheet:** UIActivityViewController (AirDrop, Files) vs Android chooser (Quick Share, Drive). `UTI: public.json` (iOS) vs `mimeType` (Android).

## I. Performance notes

- Reminder diffing is O(n) on store changes and only touches changed tasks; OS calls are serialized.
- Reconcile caps at 50 scheduled notifications (iOS limit 64), nearest first.
- Haptics are fire-and-forget; preference read is an in-memory cache hit.
- Export flushes the SQLite write queue first, so the file matches what the user just saw.

## J. Exercises

1. **Reboot survival.** Schedule a reminder, reboot the emulator, and check `dumpsys alarm`. Which permission/receiver restores it? What does `reconcileReminders` add on top?
2. **Snooze action.** Add a notification category with a "Snooze 10 min" action (`setNotificationCategoryAsync`). Handle `actionIdentifier` in `openFromResponse` without opening the app UI.
3. **Provisional auth (iOS).** Request with `allowProvisional: true`. What does the user see, and why might a to-do app prefer it?
4. **Theme without flash.** Move `applyThemePreference(...)` from module load into a `useEffect`. Cold-start in Dark and describe what you see. Why?
5. **`useEffectEvent` vs ref.** Rewrite `ActionSheet.ios` with the old ref pattern and run `npx expo lint`. Explain the rule in terms of React Compiler's purity assumptions.
6. **Import.** Using `exportSnapshot`'s `format` + `schemaVersion`, sketch `importSnapshot()` with Zod validation and a transaction that replaces all data.
