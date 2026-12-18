/**
 * Semantic haptics: the app says WHAT happened, each platform decides HOW it feels.
 * Calls are fire-and-forget and no-ops when the user turned haptics off.
 */
export interface Haptics {
  /** Something succeeded: a task completed, an item saved. */
  success(): void;
  /** A toggle went on or off (task un-completed, subtask toggled). */
  toggle(on: boolean): void;
  /** Moving through discrete values: calendar day, picker item. */
  selection(): void;
  /** A destructive or blocked action: delete confirmed, validation failed. */
  warning(): void;
}
