# TaskFlow · Phase 3: Navigation & Application Shell

New dependency: **`expo-sqlite` ~58.0.19**: used now for its synchronous key-value store (onboarding flag), and in Phase 6 for the task database.

---

## A. What this phase adds

```
src/app/
├─ _layout.tsx                Root <Stack> + Stack.Protected onboarding gate
├─ onboarding.tsx             first-run screen (headerless, safe areas)
├─ (tabs)/_layout.tsx         <NativeTabs>: Home · Tasks · Calendar · Statistics · Settings
│  ├─ (home)/_layout.tsx      <TabStack title="Today">   ┐  (group: index = "/")
│  ├─ (home)/index.tsx                                    │ each tab = its own native stack
│  ├─ tasks/…  calendar/…  statistics/…  settings/…      ┘
├─ task/[id].tsx              dynamic route, pushed over tabs; also deep-link target
├─ task/new.tsx               modal: iOS page sheet / Android full-screen dialog
├─ projects.tsx               pushed over tabs
└─ design-system.tsx          dev gallery (now reached from Settings)
```

Platform-split pieces added:

| Piece | iOS | Android | Kind |
|---|---|---|---|
| Tab bar | `UITabBarController` (glass, sidebar on iPad) | M3 `BottomNavigationView` | 3 / 3 |
| `AddTaskAction` | `+` `UIBarButtonItem` via `Stack.Toolbar` | M3 FAB (RN view, native elevation + ripple) | 3 / 2 |
| `ModalActions` | "Cancel" / bold "Save" bar buttons | close ✕ icon / "Save" text button | 3 / 2 |
| `modalScreenOptions` | page sheet | full-screen slide-up dialog | config |

Shared: `EmptyState`, `ScreenScrollView`, `TabStack`, onboarding content, `preferences` store.

## B. React Native architecture

### File-based routing → navigator tree
Expo Router reads `src/app` at **bundle time** (Metro's `require.context`), builds a route manifest, and renders React Navigation navigators from your `_layout.tsx` files. A folder with `_layout.tsx` = a navigator; files = screens; `(group)` = a navigator with no URL segment; `[param]` = path parameter. The same manifest generates `.expo/types/router.d.ts`, which is why `router.push('/task/new')` is **type-checked**, and a typo is a compile error.

### Every navigator here is native
- `Stack` → react-native-screens `ScreenStack` → `UINavigationController` / Android fragment-free native screen container. Push animation, swipe-back, header, large-title collapse: all native.
- `NativeTabs` → react-native-screens `TabsHost` → `UITabBarController` / `BottomNavigationView`.
- JS only decides **which** screens exist and their options. Transitions never run on the JS thread, so a busy JS thread cannot make a push stutter.

### Onboarding gate with `Stack.Protected`
```tsx
const onboarded = usePreference('onboarding.completed');   // sync JSI read, no flash
<Stack.Protected guard={!onboarded}> <Stack.Screen name="onboarding"/> </Stack.Protected>
<Stack.Protected guard={onboarded}>  <Stack.Screen name="(tabs)"/> … </Stack.Protected>
```
Navigation becomes a **function of state**: no imperative `router.replace('/')` after onboarding, no back-stack cleanup. Flip the flag and the route tree changes; deep links into guarded routes redirect automatically.

### Reactive preferences with `useSyncExternalStore`
`core/storage/preferences.ts` is a 40-line store: a cache, a listener set, and `useSyncExternalStore(subscribe, getSnapshot)`. This is the same primitive Zustand uses internally (Phase 5). `Storage.getItemSync` is a **synchronous JSI call** into SQLite, impossible in the old bridge architecture, where every native call was async.

## C. Android-native comparison

| TaskFlow | Android |
|---|---|
| `src/app` tree | `NavHost` graph; here the graph is the folder structure |
| `(tabs)` with a `TabStack` per tab | Bottom nav with one nested `NavHost`/back stack per destination (`saveState`/`restoreState`) |
| `backBehavior="initialRoute"` | `popUpTo(startDestination)`: Back from any tab goes to Home, then exits |
| `task/[id]` + `taskflow://task/42` | `composable("task/{id}", deepLinks = listOf(navDeepLink { uriPattern = "taskflow://task/{id}" }))`; no manifest intent-filter per route needed here, the `scheme` in app.json registers one filter for all |
| `Stack.Protected` | Conditional `startDestination` + `popUpTo(inclusive)` after onboarding |
| `preferences.ts` | DataStore Preferences + `collectAsStateWithLifecycle()` |
| FAB as RN view with `elevation` | `FloatingActionButton(containerColor = secondaryContainer)` |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| Expo Router file routes | go_router route table (declared in code) |
| `NativeTabs` (real UITabBar / BottomNavigationView) | `CupertinoTabScaffold` / `NavigationBar`, both **painted** by Flutter |
| `Stack.Protected guard` | go_router `redirect:` callback |
| per-tab stack | `StatefulShellRoute.indexedStack` |
| Deep links | go_router + platform intent/URL config per OS |

## E. Files

New: `src/core/storage/preferences.ts`, `src/core/navigation/{TabStack.tsx, modalScreenOptions.ios.ts, modalScreenOptions.android.ts}`, `src/components/{EmptyState, ScreenScrollView, AddTaskAction/*, ModalActions/*}`, all routes listed in A.
Changed: `src/app/_layout.tsx` (Protected gate, modal options), `src/components/Icon/icons.ts` (+close, folder, bell, sparkles, sun), `RuntimeInfoCard` (moved to Settings), `app.json` (+expo-sqlite plugin), `package.json`.
Removed: `src/app/index.tsx` (became `(tabs)/home/index.tsx`).

## F. Important code blocks

**1. Screen-declared toolbar items (iOS).**
```tsx
<Stack.Toolbar placement="right">
  <Stack.Toolbar.Button icon="plus" accessibilityLabel="New task" onPress={onPress} />
</Stack.Toolbar>
```
Rendered *inside the page*, it configures the enclosing stack screen's `UINavigationBar`, like SwiftUI's `.toolbar {}` modifier. The button is a native `UIBarButtonItem`, not an RN view.

**2. One component, two layouts.** Home renders `<AddTaskAction/>` after its ScrollView. On Android that's an absolutely positioned FAB; on iOS it renders **no view at all**, only header configuration. The screen code is identical.

**3. Keep the ScrollView first.** iOS large titles collapse by observing the *first* scroll view in the screen's view hierarchy. That's why `AddTaskAction` comes **after** `ScreenScrollView` inside the wrapper `View`.

**4. Typed params.** `useLocalSearchParams<'/task/[id]'>()` types `id` from the route itself.

**5. Found on the emulator.**
- *"Unmatched Route `taskflow:///`".* With Home at `(tabs)/home/index.tsx`, its URL was `/home`, and nothing matched `/`, the URL every cold start opens. Fix: make the first tab a **group**, `(tabs)/(home)/`, so its index resolves to `/`. TypeScript cannot catch this: every individual route was valid.
- *Only the selected tab had a label.* Android's BottomNavigationView defaults to `auto` (labels hidden at 4+ items). M3 labels all destinations → `labelVisibilityMode="labeled"`.

Verified on Android: onboarding → Get started → Home; flag persists across a cold start; FAB → modal; Back closes the modal; Tasks → `/task/sample-1`; Back, Back → Home (initialRoute); `adb … -d taskflow://task/hello` opens "Task hello"; Replay onboarding swaps the route tree; light and dark mode.

## G. Native vs JavaScript

| Behaviour | Where |
|---|---|
| Tab switching, tab bar rendering, re-tap scroll-to-top (iOS) | Native |
| Push/pop animations, iOS edge-swipe back, Android predictive back | Native |
| Android hardware Back popping a stack / closing the modal | Native (react-native-screens) |
| Deciding the route tree (Protected guard) | JS |
| Deep link URL → route matching | JS (Expo Router linking config) after native delivers the Intent / URL |
| Reading the onboarding flag | JS → JSI → SQLite (synchronous) |

## H. Platform differences, deliberately kept

- **Create action:** nav-bar `+` (iOS) vs FAB (Android).
- **Modal:** page sheet with Cancel/Save; swipe down dismisses (iOS) vs full-screen dialog with ✕ and Save; Back dismisses (Android).
- **Tab roots:** large collapsing titles (iOS) vs start-aligned top app bar (Android).
- **Back from a non-home tab:** goes to Home first on Android; iOS has no system Back.

## I. Performance notes

- **Native stacks keep screens mounted.** Going back doesn't re-render the previous screen; it's still there (like a Fragment back stack). Keep heavy work out of render so background screens stay cheap.
- **Tabs mount lazily** on first visit, then stay mounted. Phase 4 lists must be virtualized because of this.
- **Synchronous storage is for tiny values only.** `getItemSync` blocks the JS thread for the duration of the SQLite read: fine for a boolean at startup, wrong for a task list (Phase 6 uses async queries).
- **Header options set during render** (`<Stack.Screen options/>`, `<Stack.Toolbar/>`) are diffed by React like any element; don't create new callback identities on every render in hot screens.

## J. Exercises

1. **Trace a deep link.** Run `adb shell am start -a android.intent.action.VIEW -d "taskflow://task/hello" com.taskflow.app`. Which native component receives the Intent, which JS module turns it into a route, and why does the details screen appear *over* the tabs?
2. **Guarded deep link.** Replay onboarding (Settings), then fire the deep link from exercise 1. What happens and which line of `_layout.tsx` causes it?
3. **Move details into tabs.** Expo Router supports *shared routes*: `(tabs)/(home,tasks)/task/[id].tsx`. Try it. What changes for the tab bar visibility and Back behaviour on each platform? Which would you ship and why?
4. **`useSyncExternalStore` contract.** Remove the cache from `preferences.ts` so `getSnapshot` calls `getItemSync` and `JSON.parse` every time. Why does React warn about an infinite loop for object values but not for booleans?
5. **Unsaved-changes guard.** Sketch how `usePreventRemove` (React Navigation) would block both iOS swipe-down and Android Back on `task/new` when the form is dirty, and which native dialog you'd show on each platform.
