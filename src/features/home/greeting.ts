/**
 * Pure business logic: no React, no React Native imports.
 * Lives in the feature, is trivially unit-testable, and is identical on both platforms.
 */
export type DayPart = 'morning' | 'afternoon' | 'evening';

export function dayPartFor(date: Date): DayPart {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function greetingFor(date: Date, name?: string): string {
  const base = `Good ${dayPartFor(date)}`;
  return name ? `${base}, ${name}` : base;
}

/** Uses Hermes' built-in Intl (ICU-backed), so it follows the device locale. */
export function formatToday(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}
