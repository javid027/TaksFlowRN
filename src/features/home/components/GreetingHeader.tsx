import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { spacing } from '@/core/theme';

import { formatToday, greetingFor } from '../greeting';

/** `now` comes from useNow(), so the greeting and date update after midnight and on app resume. */
export function GreetingHeader({ now }: { now: Date }) {
  return (
    <View style={styles.container} accessibilityRole="header">
      <AppText variant="caption" tone="secondary" style={styles.date}>
        {formatToday(now)}
      </AppText>
      <AppText variant="title">{greetingFor(now)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xxs },
  date: { textTransform: 'uppercase' },
});
