/**
 * JS face of the local Kotlin module `TaskflowAndroid` (see ./android).
 *
 * Kind: typed binding to (4) a custom native Android module.
 *
 * `requireOptionalNativeModule` returns null where the module isn't linked:
 * on iOS (the module is Android-only) and in a binary built before Phase 11.
 * Callers treat null as "feature unavailable" instead of crashing.
 *
 * The class declaration is the JS↔Kotlin contract: keep it in step with
 * TaskflowAndroidModule.kt (the Expo DSL has no codegen to do it for us).
 */
import { NativeModule, requireOptionalNativeModule } from 'expo';

export interface ShortcutTask {
  id: string;
  title: string;
}

export interface WidgetTask {
  id: string;
  title: string;
  /** Epoch milliseconds. */
  dueAt: number;
  hasDueTime: boolean;
  priority: 'none' | 'low' | 'medium' | 'high';
}

declare class TaskflowAndroidModule extends NativeModule {
  installNewTaskShortcut(): Promise<void>;
  pushTaskShortcut(task: ShortcutTask): Promise<void>;
  updateTaskShortcuts(tasks: ShortcutTask[]): Promise<void>;
  removeTaskShortcuts(ids: string[]): Promise<void>;
  setWidgetTasks(tasks: WidgetTask[]): Promise<void>;
}

export default requireOptionalNativeModule<TaskflowAndroidModule>('TaskflowAndroid');
