/**
 * Introspects the JS runtime the app is actually running on.
 *
 * These globals are installed by native code *before* our bundle executes:
 *  - `HermesInternal`         set by the Hermes VM itself.
 *  - `nativeFabricUIManager`  a JSI host object installed by the Fabric renderer
 *                             (C++). Its presence means rendering goes through
 *                             the New Architecture, not the legacy UIManager.
 *  - `RN$Bridgeless`          set when the app booted without the legacy bridge:
 *                             JS ↔ native calls go through JSI directly.
 *
 * Android analogy: checking `BuildConfig` / `Build.VERSION` at runtime.
 * Flutter analogy: none: Flutter has one runtime (Dart VM/AOT) and no bridge.
 */
import { Platform } from 'react-native';

// `HermesInternal` is already declared by React Native's own globals.d.ts.
declare global {
  var nativeFabricUIManager: unknown;
  var RN$Bridgeless: boolean | undefined;
}

export interface RuntimeInfo {
  platform: string;
  osVersion: string;
  engine: 'Hermes' | 'Other';
  renderer: 'Fabric' | 'Paper';
  bridgeless: boolean;
}

export function getRuntimeInfo(): RuntimeInfo {
  return {
    platform: Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : Platform.OS,
    osVersion: Platform.OS === 'android' ? `API ${Platform.Version}` : String(Platform.Version),
    engine: typeof HermesInternal !== 'undefined' && HermesInternal != null ? 'Hermes' : 'Other',
    renderer: globalThis.nativeFabricUIManager != null ? 'Fabric' : 'Paper',
    bridgeless: globalThis.RN$Bridgeless === true,
  };
}
