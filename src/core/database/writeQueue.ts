/**
 * Serialized write queue.
 *
 * The store updates memory synchronously (UI reacts instantly, "optimistic"),
 * then enqueues the matching database write. Writes run strictly one after
 * another, in the order the user made the changes. Without the queue, "create
 * task" and an immediate "toggle complete" could hit SQLite out of order
 * (two independent Promises), and the toggle could be lost.
 *
 * On failure we report it and let the owner decide how to recover; the task
 * store reloads from the database, which is the source of truth on disk.
 *
 * Android analogy: a single-threaded `Dispatchers.IO.limitedParallelism(1)` or
 * a Room write executor. Flutter analogy: chaining Futures / a `Lock` from package:synchronized.
 */
let tail: Promise<void> = Promise.resolve();
let errorHandler: (error: unknown) => void = (error) => console.error('[writeQueue]', error);

export function onWriteError(handler: (error: unknown) => void): void {
  errorHandler = handler;
}

export function enqueueWrite(op: () => Promise<void>): Promise<void> {
  // Each op starts after the previous one settles; a failure doesn't block later writes.
  tail = tail.then(op).catch((error: unknown) => errorHandler(error));
  return tail;
}

/** Resolves when every queued write has finished. Useful before export and in tests. */
export function flushWrites(): Promise<void> {
  return tail;
}
