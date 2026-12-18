# TaskFlow · Phase 5: Task CRUD & Zustand

New dependencies (all **pure JS**, no native code, no rebuild needed):

| Package | Version | What / why |
|---|---|---|
| `zustand` | 5.1 | App state store. Hook + vanilla API, middleware (persist in Phase 6). |
| `react-hook-form` | 7.93 | Form state outside React state: fast, minimal re-renders. |
| `zod` | 4.6 | Schema = runtime validation + TypeScript type from one definition. |
| `@hookform/resolvers` | 7.0 | Bridges a Zod schema into React Hook Form. |

---

## A. What this phase adds

- **Store → Zustand** (`features/tasks/store/taskStore.ts`): create, update, delete, duplicate, toggle (with recurrence), subtasks, projects create/delete. **No screen changed**, because the Phase 4 API was Zustand-shaped.
- **Model:** `repeat` (none/daily/weekdays/weekly/monthly) and `reminderMinutesBefore` (scheduled in Phase 8). `model/recurrence.ts` computes next due dates (month-end clamping, weekday skipping).
- **Form:** `taskFormSchema.ts` (Zod), `TaskForm.tsx` (RHF + Controllers), `SubtasksEditor.tsx` (`useFieldArray`), `useDiscardGuard.ts` (`usePreventRemove`).
- **Routes:** `task/new` (create), `task/[id]` (details + actions), `task/[id]/edit` (edit), `projects` (CRUD).

New platform components:

| Component | iOS | Android | Kind |
|---|---|---|---|
| `TextField` | borderless UITextField in a grouped section | Compose **OutlinedTextField** (native text state) | 1 / 3 |
| `SelectField` | SwiftUI **Picker `.menu`** (UIMenu + checkmark) | Compose **DropdownMenu** + SelectableDropdownMenuItem | 3 / 3 |
| `FormGroup` | inset-grouped section | spaced stack (fields draw their own outline) | 2 / 2 |
| `HeaderAction` | `UIBarButtonItem` "⋯" | M3 top-app-bar icon button "⋮" | 3 / 2 |
| `confirmDestructive` | action sheet, red button + Cancel | AlertDialog, Cancel left / action right | 1 / 1 |

## B. React Native architecture

### Zustand = our store, productized
```ts
export const useTaskStore = create<TaskState>()(() => ({ tasks, projects }));
const { setState, getState } = useTaskStore;          // vanilla API, usable outside React
export const taskActions = { toggleComplete(id) { … setState(…) } };
```
Data in the store, actions as module functions: stable references, callable from notification handlers (Phase 8) and tests. Internally Zustand uses `useSyncExternalStore`, exactly what we wrote in Phase 4.

### React Hook Form = uncontrolled form state
RHF keeps values in a ref-based store; `Controller` subscribes one field at a time, so typing in Title doesn't re-render the Subtasks list. `useWatch({ name: [...] })` subscribes the form shell only to the fields that drive conditional rows (due date on/off, time on/off). Zod runs on submit, then on every change after a failed submit.

### Native text state (Android)
`useNativeState('')` creates a Kotlin-owned `ObservableState`. Compose's `OutlinedTextField` edits it on the UI thread; JS just observes `onValueChange`. That avoids the classic controlled-`TextInput` problem where a busy JS thread makes the cursor jump. Compose analogy: `rememberTextFieldState()`.

### Navigation guard
`usePreventRemove(dirty, cb)` intercepts **every** removal: ✕/Cancel, Android Back/predictive back, iOS sheet swipe-down (react-native-screens maps it to `isModalInPresentation`). The callback receives the original action and re-dispatches it only after the user confirms.

## C. Android-native comparison

| TaskFlow | Android |
|---|---|
| Zustand store + actions | Repository with `MutableStateFlow` + methods |
| `taskFormSchema` (Zod) | Validators + `data class` (kept in sync by hand) |
| RHF `Controller` | `TextFieldState` per field + a form ViewModel |
| `useDiscardGuard` | `BackHandler(enabled = isDirty)` / `OnBackPressedCallback` |
| `OutlinedTextField` via `@expo/ui` | `OutlinedTextField(state = rememberTextFieldState())`, the same composable |
| `SelectableDropdownMenuItem.Text` slot | `DropdownMenuItem(text = { Text(…) })` |
| `confirmDestructive` | `MaterialAlertDialogBuilder` (see the theme note in F) |

## D. Flutter comparison

| TaskFlow | Flutter |
|---|---|
| Zustand | Riverpod `Notifier` / Bloc `Cubit` |
| RHF + Zod | `Form` + `TextFormField(validator:)` (per-field, no schema) or `reactive_forms` |
| `useFieldArray` | Manual `List<TextEditingController>` management |
| `usePreventRemove` | `PopScope(canPop: !dirty, onPopInvokedWithResult: …)` |
| SwiftUI Picker / Compose menu | `CupertinoPicker` / `DropdownMenu`, both painted by Flutter |

## E. Files

New: `features/tasks/model/recurrence.ts`, `features/tasks/form/{taskFormSchema.ts, TaskForm.tsx, SubtasksEditor.tsx, useDiscardGuard.ts}`, `core/dialogs/confirmDestructive.{ios,android,types}.ts`, `components/{TextField, SelectField, FormGroup, HeaderAction, QuickAddField}/*`, `app/task/[id]/edit.tsx`.
Rewritten: `features/tasks/store/taskStore.ts` (Zustand), `app/task/new.tsx`, `app/task/[id].tsx` (actions), `app/projects.tsx` (CRUD).
Changed: `model/task.ts` (+repeat, +reminder), `sampleTasks.ts`, `_layout.tsx` (edit route), `icons.ts`, `ScreenScrollView` (`automaticallyAdjustKeyboardInsets`). Moved: `QuickAddField` → `components/` (now shared by Home and Projects).

## F. Important code blocks, and what the emulator taught us

**1. Form values ≠ domain model.** `toFormValues`/`toTaskInput` are the only translation points (`hasDueDate` + `Date` ↔ `dueAt: string | null`; `''` ↔ `projectId: null`; reminder key ↔ minutes).

**2. Cross-field rules in the schema *and* in the UI.** `superRefine` rejects "repeat without due date"; the Due-date switch also resets repeat/reminder when turned off, so the user never sees that error in practice. The schema is the safety net.

**3. Recurrence completes *this* occurrence and spawns the next** in **one** `setState`: one notification, one render pass.

**4. Bugs found only by running it (all fixed):**

| Symptom on emulator | Cause | Fix |
|---|---|---|
| Typing fast dropped/reordered characters ("…an d talk") | Effect pushed `value` → native state; React's value lagged native by a few keystrokes and overwrote it | Native text state is initialized once (like `defaultValue`), never pushed back |
| Dropdown items had no labels | Compose items use **slots**; a bare `<Text>` child lands in no slot. TypeScript can't catch it (`children: ReactNode`) | `<SelectableDropdownMenuItem.Text>` |
| "Give the task a title." shown on open | autoFocus → modal transition blurs the field → RHF `onTouched` validated it | `mode: 'onSubmit'` + `reValidateMode: 'onChange'` |
| Tapping a task → "Unmatched Route" | Folder index `task/[id]/index.tsx`: typed routes accepted `pathname: '/task/[id]/index'`, the runtime didn't resolve it | File + folder with the same name: `task/[id].tsx` beside `task/[id]/edit.tsx` |

**5. Dev-only trap: hardware keys and the dev menu.** In debug builds, React Native reloads on "R R" and the dev client listens for other shortcuts. Those are skipped only when the focused view is an Android `EditText`. A Compose text field isn't one, so `adb shell input text` (raw key events) containing two quick r's reloads the app. Real users type through the IME (committed text, no key events), and release builds have no dev shortcuts. When testing with adb, avoid repeated r's or use the soft keyboard.

**6. Known gap: dialogs use the AppCompat theme.** RN's `Alert` builds an `androidx.appcompat` AlertDialog styled by the Activity theme, which in the Expo template is AppCompat (teal, all-caps buttons), not Material 3. Fixing it means changing the Android app theme (`Theme.Material3.DayNight` + dynamic colors in the Application), which is native work and planned for **Phase 11 (Kotlin)**.

## G. Native vs JavaScript

| Behaviour | Where |
|---|---|
| Text editing, cursor, IME (Android form fields) | Compose (native text state) |
| Text editing (iOS form fields, subtasks, quick add) | UITextField / EditText via RN `TextInput` |
| Menus (Picker / DropdownMenu), positioning, dismissal | SwiftUI / Compose |
| Confirm dialogs, action sheets | UIKit / AppCompat |
| Back / swipe interception | Native, reported to JS via `usePreventRemove` |
| Validation, recurrence math, store updates | JS |

## H. Platform differences, deliberately kept

- **Fields:** grouped borderless rows (iOS) vs outlined fields with floating labels (Android).
- **Pickers:** inline menu on the row's value (iOS) vs dropdown anchored to a text button (Android).
- **Destructive confirm:** action sheet with Cancel (iOS) vs dialog (Android).
- **Actions entry point:** "⋯" in the nav bar → action sheet (iOS) vs "⋮" overflow → bottom sheet (Android).
- **Save button label:** "Add"/"Done" in the sheet's bar (iOS convention) and in the full-screen dialog (Android). Same words, platform placement.

## I. Performance notes

- RHF + `Controller` means typing re-renders **one** field; `useWatch` limits the shell to three watched fields.
- Subtask rows use RN `TextInput` (not one Compose host each), consistent with the Phase 2 Host rule.
- Store actions batch related changes into one `setState`.
- Native text state removes JS from the per-keystroke path on Android.

## J. Exercises

1. **Undo delete.** `deleteTask` already returns the removed task. Add `restoreTask(task)` and show an Android Snackbar (Compose `Snackbar` via `@expo/ui`) / iOS toast-less pattern (HIG: no toasts. What would you do instead?).
2. **Selector with `useShallow`.** Write `useTaskStore(useShallow((s) => s.tasks.filter(…)))` and explain why it no longer loops (compare Phase 4 exercise 2).
3. **Recurrence tests.** `nextDueDate` for Jan 31 monthly, Friday weekdays, and across a DST change at 02:30.
4. **Un-complete a repeating task.** Today it re-opens the occurrence but leaves the spawned next one. Is that right? Sketch both behaviours and pick one with reasons.
5. **iOS discard on swipe-down.** Without running iOS: which react-native-screens prop does `usePreventRemove` toggle, and what does UIKit call on your delegate when the user tries to swipe the sheet away?
6. **Field arrays.** Swap `field.id` for `index` as the subtask key, add three subtasks, type in each, delete the first. Describe what happens to the text and why.
