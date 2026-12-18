/**
 * Onboarding: one calm screen, not a carousel (minimalism rule).
 *
 * Shared on both platforms: the content and hierarchy are brand, and the
 * platform expression comes from the parts (SF/Material symbols, split Button).
 * Headerless, so this screen handles safe areas itself: edge-to-edge on Android,
 * notch and home indicator on iOS.
 */
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText/AppText';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { setPreference } from '@/core/storage/preferences';
import { spacing, useTheme } from '@/core/theme';

const FEATURES: readonly { icon: IconName; title: string; body: string }[] = [
  { icon: 'tasks', title: 'Plan your day', body: 'Tasks, subtasks and priorities in one place.' },
  { icon: 'bell', title: 'Never miss a deadline', body: 'Reminders that respect your schedule.' },
  { icon: 'statistics', title: 'See your progress', body: 'Streaks and weekly activity at a glance.' },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.body}>
        <View style={styles.hero}>
          <Icon name="complete" size={64} color={colors.accent} />
          <AppText variant="display" accessibilityRole="header">
            TaskFlow
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.center}>
            A calm place for everything you need to do.
          </AppText>
        </View>

        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.feature} accessible accessibilityLabel={`${f.title}. ${f.body}`}>
              <Icon name={f.icon} size={28} color={colors.accent} />
              <View style={styles.featureText}>
                <AppText variant="headline">{f.title}</AppText>
                <AppText variant="callout" tone="secondary">
                  {f.body}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Flipping the flag is the whole navigation: Stack.Protected re-renders
          the root navigator without this route and lands on (tabs). */}
      <Button label="Get started" onPress={() => setPreference('onboarding.completed', true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl },
  // Hero + features centered as one group; the button stays pinned to the bottom.
  body: { flex: 1, justifyContent: 'center', gap: spacing.xxl + spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm },
  center: { textAlign: 'center' },
  features: { gap: spacing.xl },
  feature: { flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' },
  featureText: { flex: 1, gap: spacing.xxs },
});
