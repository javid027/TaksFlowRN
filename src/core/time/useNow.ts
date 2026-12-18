/**
 * useNow: the current time as React state, refreshed
 *  - every minute (so "overdue" flips at 15:00 without user action), and
 *  - when the app returns to the foreground.
 *
 * App lifecycle: `AppState` is a React Native core module backed by
 *   iOS:     UIApplication didBecomeActive / willResignActive notifications
 *   Android: the Activity's onResume / onPause (via ReactActivity lifecycle)
 * Without it, a dashboard opened yesterday and resumed today would still say
 * "Good evening" and show yesterday's tasks. JS timers do not fire while the
 * app is suspended, so the interval alone is not enough.
 *
 * Android analogy: `LifecycleEventObserver` on ON_RESUME + a ticker Flow.
 * Flutter analogy: `WidgetsBindingObserver.didChangeAppLifecycleState`.
 */
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, intervalMs);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick();
    });
    // Cleanup runs on unmount: like removing an observer in onDestroy.
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [intervalMs]);

  return now;
}
