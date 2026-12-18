/**
 * Calendar-day helpers: pure TypeScript, no React, no platform code.
 *
 * Why this exists: Material 3's DatePicker (Compose) models a *calendar day*
 * as "UTC midnight in epoch millis" (`DatePickerState.selectedDateMillis`).
 * A JS `Date` is an *instant*. Mixing the two naively shifts the day for
 * anyone west of UTC: picking "16 Dec" returns 2026-12-16T00:00Z, which is the
 * evening of 15 Dec in New York. So we convert explicitly at the boundary.
 *
 * Android analogy: `LocalDate` vs `Instant` in java.time.
 * Flutter analogy: `DateUtils.dateOnly()` and the UTC flag on `DateTime`.
 */

/** Local calendar day of `date`, encoded as the UTC-midnight instant Compose expects. */
export function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/**
 * Applies a UTC-midnight day (from Compose) to `base`, keeping base's local time of day.
 * Reads UTC components on purpose: they ARE the picked calendar day.
 */
export function withCalendarDayFromUtc(base: Date, utcMidnight: Date): Date {
  const result = new Date(base);
  result.setFullYear(utcMidnight.getUTCFullYear(), utcMidnight.getUTCMonth(), utcMidnight.getUTCDate());
  return result;
}

/** Applies the local calendar day of `day` to `base`, keeping base's local time of day. */
export function withLocalCalendarDay(base: Date, day: Date): Date {
  const result = new Date(base);
  result.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
  return result;
}

/** Applies the local hour/minute of `time` to `base`, keeping base's calendar day. */
export function withTimeOfDay(base: Date, time: Date): Date {
  const result = new Date(base);
  result.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return result;
}

export function formatDay(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function formatTime(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(date);
}
