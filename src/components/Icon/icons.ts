/**
 * Semantic icon registry: one TaskFlow name → an SF Symbol (iOS) and a
 * Material Symbol (Android).
 *
 * `satisfies` makes the compiler check every name against the real symbol
 * catalogues (`sf-symbols-typescript` and expo-symbols' `AndroidSymbol` union),
 * so a typo is a build error, not a blank square at runtime.
 */
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

interface PlatformSymbol {
  ios: SFSymbol;
  android: AndroidSymbol;
}

export const icons = {
  add: { ios: 'plus', android: 'add' },
  home: { ios: 'house', android: 'home' },
  tasks: { ios: 'checklist', android: 'checklist' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  statistics: { ios: 'chart.bar', android: 'bar_chart' },
  settings: { ios: 'gearshape', android: 'settings' },
  complete: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  incomplete: { ios: 'circle', android: 'radio_button_unchecked' },
  chevronForward: { ios: 'chevron.right', android: 'chevron_right' },
  chevronBack: { ios: 'chevron.left', android: 'chevron_left' },
  postpone: { ios: 'arrow.uturn.forward', android: 'redo' },
  info: { ios: 'info.circle', android: 'info' },
  close: { ios: 'xmark', android: 'close' },
  folder: { ios: 'folder', android: 'folder' },
  bell: { ios: 'bell', android: 'notifications' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  sun: { ios: 'sun.max', android: 'light_mode' },
  check: { ios: 'checkmark', android: 'check' },
  flag: { ios: 'flag', android: 'flag' },
  notes: { ios: 'note.text', android: 'notes' },
  more: { ios: 'ellipsis.circle', android: 'more_vert' },
  repeat: { ios: 'repeat', android: 'repeat' },
  clock: { ios: 'clock', android: 'schedule' },
  remove: { ios: 'minus.circle.fill', android: 'remove_circle' },
} as const satisfies Record<string, PlatformSymbol>;

export type IconName = keyof typeof icons;
