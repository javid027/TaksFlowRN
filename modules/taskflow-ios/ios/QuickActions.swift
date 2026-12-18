import ExpoModulesCore
import UIKit

/// The payload as JS receives it from `consumePendingQuickAction`.
struct QuickActionRecord: Record {
  @Field var kind: String = ""
  @Field var taskId: String? = nil
}

/// What a Home Screen quick action asks the app to do. JS maps it to a route.
struct QuickActionPayload {
  /// "new-task" or "task"
  let kind: String
  let taskId: String?

  /// Event body for `sendEvent` (which takes `[String: Any?]`).
  var eventBody: [String: Any?] {
    ["kind": kind, "taskId": taskId]
  }

  var record: QuickActionRecord {
    var record = QuickActionRecord()
    record.kind = kind
    record.taskId = taskId
    return record
  }

  init(kind: String, taskId: String?) {
    self.kind = kind
    self.taskId = taskId
  }

  /// Parses an item TaskFlow published; returns nil for anything else.
  init?(shortcutItem item: UIApplicationShortcutItem) {
    switch item.type {
    case QuickActions.newTaskType:
      self.init(kind: "new-task", taskId: nil)
    case QuickActions.taskType:
      guard let id = item.userInfo?["taskId"] as? String, !id.isEmpty else { return nil }
      self.init(kind: "task", taskId: id)
    default:
      return nil
    }
  }
}

/**
 Hand-off point between the AppDelegate (which iOS calls) and the JS module
 (which may not exist yet).

 - App running, JS listening → deliver immediately (`handler`).
 - Cold launch from a quick action → iOS calls the delegate before React Native
   has loaded the JS bundle, so the payload is parked in `pending` and JS
   collects it once at startup (`consumePendingQuickAction`).

 Threading: every access happens on the main queue (UIKit calls the delegate
 there; the module hops to main for the rest), so no locks are needed.

 Android has no equivalent problem: a shortcut there is a plain deep-link intent.
 */
enum QuickActions {
  static let newTaskType = "com.taskflow.app.new-task"
  static let taskType = "com.taskflow.app.task"

  static var pending: QuickActionPayload?
  static var handler: ((QuickActionPayload) -> Void)?

  static func deliver(_ payload: QuickActionPayload) {
    if let handler {
      handler(payload)
    } else {
      pending = payload
    }
  }
}

/**
 Receives UIApplicationDelegate callbacks without touching AppDelegate.swift.

 Kind: (4) custom native iOS code. Expo's `ExpoAppDelegate` forwards every
 delegate call to subscribers listed under `apple.appDelegateSubscribers` in
 expo-module.config.json (the generated ExpoModulesProvider registers them).
 That's the CNG-friendly way to hook the AppDelegate: `ios/` is generated and
 never edited by hand.

 Android analogy: a ReactActivityLifecycleListener / handling the shortcut
 Intent in onCreate/onNewIntent.
 */
public class TaskflowAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  /// Quick action chosen while the app runs (warm) or right after a cold launch.
  public func application(
    _ application: UIApplication,
    performActionFor shortcutItem: UIApplicationShortcutItem,
    completionHandler: @escaping (Bool) -> Void
  ) {
    guard let payload = QuickActionPayload(shortcutItem: shortcutItem) else {
      completionHandler(false)
      return
    }
    QuickActions.deliver(payload) // already on the main thread (UIKit delegate call)
    completionHandler(true)
  }
}
