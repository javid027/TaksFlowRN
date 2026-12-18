import ExpoModulesCore
import UIKit

/// A task as JS sends it: a Record is filled from a JS object, field by field.
struct ShortcutTaskRecord: Record {
  @Field var id: String = ""
  @Field var title: String = ""
}

/**
 TaskflowIOS: the iOS-only platform features Expo doesn't ship.

 Kind: (4) custom native iOS module, Expo Modules API (classic
 `ModuleDefinition` DSL; the macro-based API 2.0 needs SDK 59+).

 How JS reaches this class (New Architecture): `requireNativeModule('TaskflowIOS')`
 returns a JSI host object. Each Function/AsyncFunction is a property on it;
 a call goes JS → C++ (JSI) → Swift. No bridge, no codegen.

 Currently: Home Screen quick actions (long-press the app icon). The "Today"
 widget uses expo-widgets instead of hand-written WidgetKit code.
 */
public final class TaskflowIOSModule: Module {
  /// iOS shows at most 4 quick actions; one is always "New task".
  private static let maxRecentTasks = 3

  public func definition() -> ModuleDefinition {
    Name("TaskflowIOS")

    Events("onQuickAction")

    // Become the live receiver for quick actions while JS is running.
    OnCreate {
      DispatchQueue.main.async { [weak self] in
        QuickActions.handler = { payload in
          self?.sendEvent("onQuickAction", payload.eventBody)
        }
      }
    }

    OnDestroy {
      DispatchQueue.main.async {
        QuickActions.handler = nil
      }
    }

    /// A cold launch's quick action, parked by the AppDelegate subscriber. Returned once.
    AsyncFunction("consumePendingQuickAction") { () -> QuickActionRecord? in
      let payload = QuickActions.pending
      QuickActions.pending = nil
      return payload?.record
    }.runOnQueue(.main)

    /**
     Sets the dynamic quick actions: "New task" + up to 3 recent tasks
     (most recent first). UIApplication is main-thread only, hence `.main`.
     */
    AsyncFunction("setQuickActions") { (recent: [ShortcutTaskRecord]) in
      var items = [
        UIApplicationShortcutItem(
          type: QuickActions.newTaskType,
          localizedTitle: "New Task",
          localizedSubtitle: nil,
          icon: UIApplicationShortcutIcon(systemImageName: "plus"),
          userInfo: nil
        )
      ]
      for task in recent.prefix(Self.maxRecentTasks) {
        items.append(
          UIApplicationShortcutItem(
            type: QuickActions.taskType,
            localizedTitle: task.title,
            localizedSubtitle: nil,
            icon: UIApplicationShortcutIcon(systemImageName: "checkmark.circle"),
            userInfo: ["taskId": task.id as NSString]
          )
        )
      }
      UIApplication.shared.shortcutItems = items
    }.runOnQueue(.main)

    /// The recent-task actions iOS currently holds (they persist across launches).
    AsyncFunction("getRecentTaskActions") { () -> [[String: String]] in
      (UIApplication.shared.shortcutItems ?? []).compactMap { item in
        guard item.type == QuickActions.taskType, let id = item.userInfo?["taskId"] as? String else { return nil }
        return ["id": id, "title": item.localizedTitle]
      }
    }.runOnQueue(.main)
  }
}
