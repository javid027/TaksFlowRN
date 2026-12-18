/**
 * Live OS permission state for the Settings screen.
 *
 * The user can change permissions OUTSIDE the app (system Settings), so the
 * value is re-read whenever the app returns to the foreground. Same lifecycle
 * signal as useNow (AppState 'active' ≈ onResume / sceneDidBecomeActive).
 */
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getNotificationPermission, hasExactAlarmPermission, type PermissionState } from '@/core/notifications/notificationService';

export function useNotificationStatus() {
  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [exactAlarms, setExactAlarms] = useState(true);

  const refresh = useCallback(async () => {
    const [p, e] = await Promise.all([getNotificationPermission(), hasExactAlarmPermission()]);
    setPermission(p);
    setExactAlarms(e);
  }, []);

  useEffect(() => {
    // Subscribe-to-external-system shape: state is set only in async callbacks
    // (when the OS answers), never synchronously in the effect body, so no
    // cascading re-render (react-hooks/set-state-in-effect).
    let active = true;
    const load = () =>
      Promise.all([getNotificationPermission(), hasExactAlarmPermission()]).then(([p, e]) => {
        if (!active) return;
        setPermission(p);
        setExactAlarms(e);
      });
    void load();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  return { permission, exactAlarms, refresh };
}
