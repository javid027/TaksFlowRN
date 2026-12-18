# TaskFlow · Phase 4: Home Dashboard & Task List

No new dependencies. Everything here is RN core plus components from Phases 2–3 (and `@expo/ui` progress bars).

---

## A. What this phase adds

**Domain (pure TypeScript, platform-independent)**
- `features/tasks/model/task.ts`: `Task`, `Subtask`, `Project`, priority ranking.
- `features/tasks/model/selectors.ts`: *the* definitions of today / overdue / priority / daily progress / list sections. Every screen reuses them.
- `core/date/days.ts`, `core/date/relative.ts`: day arithmetic and "Today, 3:00 PM"-style labels.

**State**
- `features/tasks/store/taskStore.ts`: an **interim** shared store (`useTaskStore(selector)` + `taskActions`), Zustand-shaped so Phase 5 swaps internals without touching screens.
- `core/time/useNow.ts`: the clock as React state, refreshed every minute and on app foreground (`AppState`).

**UI**
| Piece | iOS | Android | Kind |
|---|---|---|---|
| `TaskCheckbox` | Reminders circle | M3 checkbox (18-dp box, 40-dp state layer) | 2 / 2 |
| `ProgressBar` | SwiftUI `ProgressView(.linear)` | Compose M3 `LinearProgressIndicator` | 3 / 3 |
| `taskListChrome` | sticky bold headers, inset hairlines | non-sticky primary headers, no dividers | 2 / 2 |
| `TaskRow` | shared; gray highlight on press | shared; ripple on press | 1 |
| `TaskSectionList` | RN `SectionList` (virtualized) | same | 1 |
| `QuickAddField` | `TextInput` → UITextField | `TextInput` → EditText | 1 |

**Screens**: Home = greeting → progress → quick add → Today → Priority. Tasks = Overdue / Today / Upcoming / No date / Completed. Details = real task with due, priority, project, notes and toggleable subtasks.

## B. React Native architecture

### State layers in practice
| Kind | Example | Where |
|---|---|---|
| UI state | quick-add text | `useState` in `QuickAddField` |
| App state | the task list | `taskStore` (shared, outside React) |
| Derived state | today / priority / progress / sections | `useMemo(selector(tasks, now))` in hooks |
| Persisted | (Phase 6) | SQLite |

### Why the store lives outside React
Native tabs keep Home, Tasks and Details **mounted at the same time**. Completing a task on Home must update Tasks immediately. `useState` in one screen can't do that; a module-level store with `useSyncExternalStore` can. Every subscribed component re-renders when the store changes, and `React.memo` keeps unaffected rows from re-rendering.

### Immutability is what makes memo work
`toggleComplete` produces a **new** `tasks` array containing a **new** object for the toggled task, and the **same** objects for all others. `TaskRow` is `memo`'d, so only the toggled row re-renders. Compose gets the same effect from `@Stable`/`@Immutable` data plus structural equality. Flutter gets it from `const` widgets and `==` in `shouldRebuild`.

### Selector rule
Selectors passed to `useTaskStore` must return **existing references** (`s.tasks`, `s.tasks.find(...)`). Building a new array in a selector makes every snapshot look different, so `useSyncExternalStore` re-renders forever. Derive arrays with `useMemo` *after* selecting. Zustand has the exact same rule (or `useShallow`).

### Virtualization
`SectionList` → `VirtualizedList` → renders only a window of rows around the viewport and replaces the rest with spacer views. Unlike RecyclerView/LazyColumn, it **unmounts and remounts** rows rather than recycling native views, so rows must be cheap: memoized, primitive props, stable callbacks.

## C. Android-native comparison

| TaskFlow | Android |
|---|---|
| `selectors.ts` (pure, `now` injected) | Domain use-cases taking a `Clock` |
| `useDashboard()` with `useMemo` | `ViewModel` + `combine(tasks, clock).stateIn(...)` |
| `taskStore` + `useSyncExternalStore` | Repository exposing `StateFlow<List<Task>>`, `collectAsStateWithLifecycle()` |
| `TaskRow` memo + stable callbacks | Stable lambdas (`remember { { id -> … } }`) so `LazyColumn` items skip recomposition |
| `SectionList` sticky headers (iOS only) | `LazyColumn { stickyHeader { } }` |
| `useNow` + `AppState` | `LifecycleEventObserver(ON_RESUME)` + ticker |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| `SectionList` | `CustomScrollView` + `SliverList` per section (+ `SliverPersistentHeader` for sticky) |
| `React.memo(TaskRow)` | `const` constructors / splitting widgets so `setState` rebuilds less |
| `useMemo` derivations | Riverpod `Provider` that `ref.watch`es other providers |
| interim store | `ChangeNotifier` / `StateNotifier` |
| Native UISwitch/Compose progress | Flutter-painted `LinearProgressIndicator` / `CupertinoActivityIndicator` |

## E. Files

New: `core/date/days.ts`, `core/date/relative.ts`, `core/time/useNow.ts`, `features/tasks/{model/task.ts, model/selectors.ts, model/index.ts, data/sampleTasks.ts, store/taskStore.ts, hooks/useTaskListBindings.ts, components/TaskRow.tsx, components/TaskGroup.tsx, components/TaskSectionList.tsx, components/taskListChrome.ios.tsx, components/taskListChrome.android.tsx}`, `features/home/{useDashboard.ts, components/DailyProgressCard.tsx, components/QuickAddField.tsx}`, `components/TaskCheckbox/*`, `components/ProgressBar/*`.
Changed: `(tabs)/(home)/index.tsx`, `(tabs)/tasks/index.tsx`, `task/[id].tsx`, `GreetingHeader.tsx` (takes `now`), `ScreenScrollView.tsx` (keyboard props), `icons.ts`.

## F. Important code blocks

**1. `now` is injected, never read inside selectors.**
```ts
export function isOverdue(task: Task, now: Date): boolean
const today = useMemo(() => selectTodayTasks(tasks, now), [tasks, now]);
```
Deterministic for tests; the dashboard updates itself when the minute or day changes.

**2. Rows don't receive `now`.** The parent computes `dueLabel`/`overdue` (`rowMeta`) and passes primitives. Rows re-render when their label *string* changes, not every time the clock ticks.

**3. One callback for all rows.**
```ts
const onPress = useCallback((id: string) => router.push({ pathname: '/task/[id]', params: { id } }), []);
<TaskRow … onPress={onPress} />      // row calls onPress(task.id)
```
An inline `() => router.push(...)` per row would be a new function every render and defeat `memo`.

**4. Parameterized selectors.**
```ts
const task = useTaskStore(useCallback((s) => s.tasks.find((t) => t.id === id), [id]));
```

**5. `Platform.OS` vs split file.** `TaskRow` differs only in press feedback, so a single prop uses `Platform.OS`. `TaskCheckbox` differs in structure, so it's split.

## G. Native vs JavaScript

| Behaviour | Where |
|---|---|
| Scrolling, fling, overscroll, sticky header pinning | Native scroll view (UIScrollView / ScrollView) |
| Which rows exist (windowing) | JS (VirtualizedList) |
| Ripple, text rendering, cursor, IME, autocorrect | Native |
| Progress bar drawing and its value animation | SwiftUI / Compose |
| Grouping, sorting, labels, overdue detection | JS (pure selectors) |
| Foreground detection | Native lifecycle → `AppState` event → JS |

## H. Platform differences, deliberately kept

- **Completion control:** circle (iOS has no checkbox) vs M3 checkbox.
- **Section headers:** sticky bold titles (iOS plain table) vs scrolling primary labels (M3).
- **Dividers:** inset hairlines (iOS) vs none (M3).
- **Progress bar:** thin system bar vs M3 indicator with gap and stop dot.

## I. Performance notes

- **Clock ticks are cheap.** A tick re-runs the memoized selectors (O(n)) and re-renders the screen. Memoized rows skip unless their label changed.
- **Dashboard groups are eager** (`.map`) but bounded (today + three priority tasks). Anything unbounded goes through `SectionList`.
- **Measured on the emulator:** toggles, quick add and subtask changes propagated across Home, Tasks and Details instantly. Profiling with real data sizes is Phase 13.
- **FlashList not added** (no-unnecessary-dependencies rule). Revisit if profiling shows blank cells or dropped frames at scale.

## J. Exercises

1. **Prove memo works.** Add `console.log('render', task.title)` to `TaskRowImpl`. Toggle one task. How many rows log? Then change `onPress={onPress}` to `onPress={(id) => onPress(id)}` in `TaskSectionList` and repeat. Explain the difference.
2. **Break the selector rule.** Use `useTaskStore((s) => s.tasks.filter((t) => !t.completedAt))` in a screen. What happens, and why does `useMemo` after selection fix it?
3. **Midnight.** Set the emulator clock to 23:59, open Home, wait two minutes. Which part of the code makes "Today" roll over? What if the app is backgrounded across midnight?
4. **Sticky headers on Android.** Set `STICKY_SECTION_HEADERS = true` in the Android chrome. Why does M3 discourage it, and what would Compose's `stickyHeader` need to look right (background, elevation)?
5. **Selector tests.** Write test cases for `selectTaskSections` covering: an all-day task due today (not overdue at 23:00), a timed task due 5 minutes ago (overdue), and a completed overdue task (Completed, not Overdue).
6. **Swap prediction.** Read `taskStore.ts` and list exactly which lines Phase 5 replaces with Zustand. Which public names must stay identical so no screen changes?
