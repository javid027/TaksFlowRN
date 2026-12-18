/**
 * JS face of the local Swift module `TaskflowIOS` (see ./ios).
 *
 * Kind: typed binding to (4) a custom native iOS module.
 * `requireOptionalNativeModule` returns null on Android and in binaries built
 * before Phase 12, so callers treat null as "feature unavailable".
 * The class declaration is the hand-written JS↔Swift contract: keep it in step
 * with TaskflowIOSModule.swift.
 */
import { NativeModule, requireOptionalNativeModule } from 'expo';

export interface ShortcutTask {
  id: string;
  title: string;
}

export type QuickAction = { kind: 'new-task'; taskId?: null } | { kind: 'task'; taskId: string };

type TaskflowIOSEvents = {
  onQuickAction: (action: QuickAction) => void;
};

declare class TaskflowIOSModule extends NativeModule<TaskflowIOSEvents> {
  consumePendingQuickAction(): Promise<QuickAction | null>;
  setQuickActions(recent: ShortcutTask[]): Promise<void>;
  getRecentTaskActions(): Promise<ShortcutTask[]>;
}

export default requireOptionalNativeModule<TaskflowIOSModule>('TaskflowIOS');
