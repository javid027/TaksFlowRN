/**
 * Small, typed, reactive key-value preferences.
 *
 * Storage: `expo-sqlite/kv-store`, a key-value table inside SQLite. Its *Sync
 * methods run on the JS thread through JSI: the call goes straight into
 * C++ → SQLite and returns a value. No Promise, no bridge round-trip. That is
 * why we can read `onboarding.completed` during the very first render and
 * pick the right screen with no "loading" flash.
 *
 * Reactivity: `useSyncExternalStore` is React's official way to subscribe a
 * component to state that lives outside React. Zustand (Phase 5) is built on
 * exactly this hook; here it's 20 lines, so we don't need a library yet.
 *
 * Android analogy: DataStore<Preferences> exposed as a Flow + collectAsState().
 * Flutter analogy: SharedPreferences + a ValueNotifier/ChangeNotifier.
 */
import { useSyncExternalStore } from 'react';
import { Storage } from 'expo-sqlite/kv-store';

/** Every key and its value type lives here: one source of truth, no string typos. */
export interface PreferenceSchema {
  'onboarding.completed': boolean;
  /** 0 = Sunday, 1 = Monday. */
  'calendar.weekStartsOn': 0 | 1;
  /** 'system' follows the OS; the others override it app-wide (native views included). */
  'appearance.theme': 'system' | 'light' | 'dark';
  'haptics.enabled': boolean;
  /** The user's in-app switch. The OS permission is separate and can still be denied. */
  'notifications.enabled': boolean;
}
export type PreferenceKey = keyof PreferenceSchema;

const DEFAULTS: PreferenceSchema = {
  'onboarding.completed': false,
  'calendar.weekStartsOn': 0,
  'appearance.theme': 'system',
  'haptics.enabled': true,
  'notifications.enabled': true,
};

// In-memory cache: getSnapshot runs on every render of every subscriber, so it
// must be cheap and must return the same value until something changes.
const cache = new Map<PreferenceKey, PreferenceSchema[PreferenceKey]>();
const listeners = new Set<() => void>();

export function getPreference<K extends PreferenceKey>(key: K): PreferenceSchema[K] {
  if (!cache.has(key)) {
    const raw = Storage.getItemSync(key);
    cache.set(key, raw === null ? DEFAULTS[key] : (JSON.parse(raw) as PreferenceSchema[K]));
  }
  return cache.get(key) as PreferenceSchema[K];
}

export function setPreference<K extends PreferenceKey>(key: K, value: PreferenceSchema[K]): void {
  Storage.setItemSync(key, JSON.stringify(value));
  cache.set(key, value);
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePreference<K extends PreferenceKey>(key: K): PreferenceSchema[K] {
  return useSyncExternalStore(subscribe, () => getPreference(key));
}
