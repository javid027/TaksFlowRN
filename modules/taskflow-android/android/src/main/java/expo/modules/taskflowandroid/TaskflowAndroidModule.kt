package expo.modules.taskflowandroid

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.taskflowandroid.shortcuts.LauncherShortcuts
import expo.modules.taskflowandroid.widget.TodayWidget
import expo.modules.taskflowandroid.widget.WidgetSnapshot
import expo.modules.taskflowandroid.widget.WidgetTask

/** A task as JS sends it. A Record is converted from a JS object field by field. */
class ShortcutTask : Record {
  @Field val id: String = ""
  @Field val title: String = ""
}

/** A widget candidate as JS sends it (dueAt in epoch ms; JS numbers are doubles). */
class WidgetTaskRecord : Record {
  @Field val id: String = ""
  @Field val title: String = ""
  @Field val dueAt: Double = 0.0
  @Field val hasDueTime: Boolean = false
  @Field val priority: String = "none"
}

/**
 * TaskflowAndroid: the Android-only platform features Expo doesn't ship.
 *
 * Kind: (4) custom native Android module, written with the Expo Modules API
 * (classic `ModuleDefinition` DSL; the annotation-based API 2.0 needs SDK 59+).
 *
 * How JS reaches this class (New Architecture):
 *   JS `requireNativeModule('TaskflowAndroid')` → a JSI host object created by
 *   expo-modules-core. Each Function/AsyncFunction below becomes a property on
 *   that object; calling it goes JS → C++ (JSI) → JNI → this Kotlin lambda.
 *   No JSON bridge, no codegen step: the DSL is the type declaration.
 *   `Function` runs synchronously on the JS thread; `AsyncFunction` returns a
 *   Promise and runs on a background queue.
 *
 * Android analogy: a small "platform adapter" class in your data layer, except
 * the caller is JavaScript instead of a ViewModel.
 */
class TaskflowAndroidModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TaskflowAndroid")

    // ---- Launcher shortcuts (long-press the app icon) ----

    /** Publishes the static-feeling "New task" shortcut. Idempotent; call on startup. */
    AsyncFunction("installNewTaskShortcut") {
      LauncherShortcuts.installNewTask(context)
    }

    /**
     * A task was opened: push it as a dynamic shortcut. The OS keeps the most
     * recent ones (up to its per-app limit) and uses the push as a usage
     * signal for launcher/assistant ranking.
     */
    AsyncFunction("pushTaskShortcut") { task: ShortcutTask ->
      LauncherShortcuts.pushTask(context, task.id, task.title)
    }

    /** Tasks renamed: update any shortcut showing the old title (pinned ones too). */
    AsyncFunction("updateTaskShortcuts") { tasks: List<ShortcutTask> ->
      LauncherShortcuts.updateTitles(context, tasks.associate { it.id to it.title })
    }

    /** Tasks completed or deleted: remove their shortcuts and disable pinned copies. */
    AsyncFunction("removeTaskShortcuts") { ids: List<String> ->
      LauncherShortcuts.remove(context, ids)
    }

    // ---- Home-screen widget ----

    /**
     * Tasks changed: store the widget's snapshot and redraw every placed widget.
     * `Coroutine` = a suspend body; Glance's updateAll is a suspend function.
     */
    AsyncFunction("setWidgetTasks") Coroutine { tasks: List<WidgetTaskRecord> ->
      WidgetSnapshot.write(
        context,
        tasks.map { WidgetTask(it.id, it.title, it.dueAt.toLong(), it.hasDueTime, it.priority) },
      )
      TodayWidget.updateAll(context)
    }

    // ---- Native lifecycle ----

    // The user is leaving the app (Home, Recents, another app): the moment the
    // widget is about to become visible. Redraw it from native code so "overdue"
    // and "today" are evaluated against the current time, with no JS involved.
    OnActivityEntersBackground {
      TodayWidget.updateAllAsync(context)
    }
  }
}
