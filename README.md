<div align="center">

<img src="docs/screenshots/hero.png" alt="TaskFlow on Android: Today, Tasks (dark), Calendar and Statistics (dark)" width="100%" />

# TaskFlow

**A to-do app that feels native on both platforms: Material 3 on Android, the Human Interface Guidelines on iOS. Business logic is shared; the UI splits only where the platforms genuinely differ.**

React Native 0.88 · Expo SDK 58 · New Architecture (Fabric, bridgeless) · TypeScript (strict) · Hermes

</div>

---

## Why this project

TaskFlow was built phase by phase as a study of **how React Native really works**: what runs in JavaScript, what is truly native, and where each platform should be allowed to look and behave like itself. Every component documents which of these it is:

1. **React Native core**: `View`, `Text`, `SectionList`, …
2. **Platform-specific RN implementation**: separate `.ios.tsx` / `.android.tsx` files
3. **Native-backed library**: SwiftUI / Jetpack Compose via `@expo/ui`, Reanimated, Gesture Handler, …
4. **Custom native code**: TaskFlow's own Kotlin and Swift modules

Nothing JavaScript is dressed up as native, and nothing is made native just to show it can be.

## Screenshots

> Captured from the Android emulator (Android 17 / API 37). iOS screenshots will follow the first iOS build (see [Status](#status)).

| Today | Tasks | Task details | New task |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/home.png" width="200" alt="Today dashboard with progress and today's tasks" /> | <img src="docs/screenshots/tasks.png" width="200" alt="Task list grouped into Overdue, Today and Upcoming" /> | <img src="docs/screenshots/task-details.png" width="200" alt="Task details with subtasks" /> | <img src="docs/screenshots/new-task.png" width="200" alt="New task form with Material 3 fields and switches" /> |

| Calendar | Statistics | Settings | Actions sheet |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/calendar.png" width="200" alt="Month calendar with task indicators" /> | <img src="docs/screenshots/statistics.png" width="200" alt="Completion rate, streak, 7-day chart and activity heatmap" /> | <img src="docs/screenshots/settings.png" width="200" alt="Settings: theme, reminders, haptics, week start, export" /> | <img src="docs/screenshots/actions-sheet.png" width="200" alt="Material 3 modal bottom sheet with task actions" /> |

**Dark mode** follows the system or a per-app override, including the native Compose / SwiftUI controls:

| Today | Tasks | Statistics |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home-dark.png" width="200" alt="Today in dark mode" /> | <img src="docs/screenshots/tasks-dark.png" width="200" alt="Tasks in dark mode" /> | <img src="docs/screenshots/statistics-dark.png" width="200" alt="Statistics in dark mode with its own validated colors" /> |

**Swipe actions:** swipe right to complete, left to move a task to tomorrow, running on the UI thread:

<img src="docs/screenshots/swipe-actions.png" width="480" alt="A row swiped left showing 'Tomorrow' and a row swiped right showing 'Done'" />

**Beyond the app:** a home-screen widget and launcher shortcuts, written in Kotlin:

| Widget + launcher shortcuts | Onboarding |
|:---:|:---:|
| <img src="docs/screenshots/android-home-screen.png" width="200" alt="Today widget on the home screen and the app icon's shortcut menu" /> | <img src="docs/screenshots/onboarding.png" width="200" alt="Onboarding screen" /> |

## Features

- **Tasks:** priorities, due dates (all-day or timed), subtasks, projects, repeat rules (daily, weekdays, weekly, monthly) and reminders.
- **Today dashboard:** progress, quick add, overdue first.
- **Calendar:** month grid with per-day indicators; the week starts on Sunday or Monday.
- **Statistics:** completion rate, streaks, a 7-day chart and a 20-week activity heatmap, with chart colors validated for contrast and ordered lightness in light and dark mode.
- **Reminders:** local notifications with exact alarms on Android and a dedicated notification channel; tapping one opens the task.
- **Swipe gestures and layout animations:** haptics on both platforms, and reduced-motion aware.
- **Home-screen widget and launcher shortcuts:** Kotlin + Glance on Android; WidgetKit (via `expo-widgets`) + Swift quick actions on iOS.
- **Offline-first storage:** SQLite with migrations, transactions and a serialized write queue.
- **Data export:** a JSON file through the native share sheet.
- **Accessibility:** labelled controls, grouped figures, swipe actions mirrored as screen-reader actions.

## Tech stack

| Area | Choice |
|---|---|
| Framework | React Native 0.88 (New Architecture), Expo SDK 58, Hermes |
| Language | TypeScript 6, `strict`, type-checked twice (iOS and Android module resolution) |
| Navigation | Expo Router: typed routes, native stack, `NativeTabs` |
| Native UI | `@expo/ui` (SwiftUI on iOS, Jetpack Compose on Android), SF Symbols / Material Symbols |
| State | Zustand (memory) with write-through to SQLite (`expo-sqlite`) |
| Forms | React Hook Form + Zod |
| Motion | Reanimated 4 (worklets on the UI thread), Gesture Handler 3 |
| Platform | expo-notifications, expo-haptics, expo-sharing, expo-file-system, expo-widgets |
| Custom native | `modules/taskflow-android` (Kotlin, Glance), `modules/taskflow-ios` (Swift) |
| Quality | ESLint (`expo lint`), Jest (`jest-expo`, iOS + Android projects), React Native Testing Library |

## Architecture at a glance

```
src/
  app/            Expo Router routes only: every file is a screen; _layout files are navigators
  components/     design-system components, split per platform where the UX differs
  core/           theme, dates, database, storage, haptics, notifications (no feature code)
  features/       tasks, calendar, statistics, widgets, settings: model → store → hooks → UI
  test/           test factories and render helpers
modules/
  taskflow-android/   Kotlin: launcher shortcuts + Glance "Today" widget
  taskflow-ios/       Swift: Home Screen quick actions (AppDelegate subscriber)
```

- **Pure models:** dates, selectors, recurrence, statistics and the widget timeline are plain TypeScript functions of `(tasks, now)`, unit-tested in a pinned time zone (including DST edges).
- **Memory first, SQLite as the source of truth:** the UI reads synchronously from Zustand; writes are queued to SQLite; on a write failure the store reloads from disk.
- **Continuous Native Generation:** `android/` and `ios/` are generated; native configuration lives in `app.json`, config plugins and the local modules.

Each development phase has a detailed write-up, covering the architecture, comparisons with native Android and Flutter, what was verified, and exercises:
[01 Architecture](docs/phase-01-architecture.md) · [02 Design system](docs/phase-02-design-system.md) · [03 Navigation](docs/phase-03-navigation.md) · [04 Dashboard & list](docs/phase-04-dashboard-and-list.md) · [05 CRUD & Zustand](docs/phase-05-crud-and-zustand.md) · [06 SQLite](docs/phase-06-sqlite-persistence.md) · [07 Calendar](docs/phase-07-calendar.md) · [08 Notifications, haptics, settings](docs/phase-08-notifications-haptics-settings.md) · [09 Statistics](docs/phase-09-statistics.md) · [10 Animations & gestures](docs/phase-10-animations-gestures.md) · [11 Kotlin](docs/phase-11-kotlin-integration.md) · [12 Swift](docs/phase-12-swift-integration.md)

## Getting started

**Requirements:** Node 24 LTS. **Android:** Android Studio / SDK and JDK 17. **iOS:** a Mac with Xcode and CocoaPods ([step-by-step iPhone guide](docs/mac-setup.md)).

TaskFlow uses native modules, so it runs as a **development build**, not in Expo Go.

```bash
npm ci
npx expo run:android      # build + install on an emulator/device, starts Metro
npx expo run:ios --device # on a Mac, with an iPhone connected
```

After the first build, `npm start` is enough while you only change JavaScript.

| Script | What it does |
|---|---|
| `npm run typecheck` | `tsc` twice: iOS and Android module resolution |
| `npm run lint` | ESLint (`eslint-config-expo`) |
| `npm test` | Jest, every suite on both the iOS and Android projects |
| `npm run doctor` | `expo-doctor` dependency and config checks |

## Status

| | |
|---|---|
| Android | Built and verified on the emulator through Phase 12 (widget, shortcuts, reminders, gestures) |
| iOS | Code complete, **not yet built**: the Swift module and the WidgetKit widget await their first Xcode build |
| Tests | Jest suites for models, store and components (Phase 13, in progress) |
| Next | Phase 13 performance measurements · Phase 14 release builds (EAS) |
