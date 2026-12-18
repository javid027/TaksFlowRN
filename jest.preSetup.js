/**
 * Runs FIRST (before Gesture Handler's own jestSetup.js), because some mocks
 * must exist before library setup code imports the real modules.
 */

// Gesture Handler 3 binds itself to the Worklets UI runtime on a microtask at
// import time. Under Jest, Worklets is the web build (see the resolver in
// jest.config.js), which has no UI runtime and throws asynchronously, failing
// whole suites. Nothing in a unit test runs on a UI thread: make it a no-op.
// Both copies: the package ships TS sources (src/) and compiled JS
// (lib/module/); which one loads depends on the entry point, and stack traces
// show src/ either way because of source maps. Gesture Handler's own
// jestSetup.js mocks both paths for the same reason.
// (jest.mock factories must be inline: babel-jest hoists them.)
jest.mock('react-native-gesture-handler/src/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => undefined,
}));
jest.mock('react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => undefined,
}));

// Preferences live in expo-sqlite's key-value store, a native module.
// An in-memory Map gives tests the same sync API with defaults on first read.
jest.mock('expo-sqlite/kv-store', () => {
  const data = new Map();
  const Storage = {
    getItemSync: (key) => (data.has(key) ? data.get(key) : null),
    setItemSync: (key, value) => void data.set(key, value),
    removeItemSync: (key) => void data.delete(key),
    clearSync: () => data.clear(),
  };
  return { Storage, default: Storage };
});
