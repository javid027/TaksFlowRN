import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText/AppText';
import { Card } from '@/components/Card/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { spacing } from '@/core/theme';
import type { DailyProgress } from '@/features/tasks/model';

export function DailyProgressCard({ progress }: { progress: DailyProgress }) {
  const { done, total, ratio } = progress;
  const summary = total === 0 ? 'Nothing due today' : done === total ? 'All done for today' : `${done} of ${total} done`;

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="headline">Today’s progress</AppText>
        <AppText variant="callout" tone="secondary">
          {total === 0 ? '' : `${Math.round(ratio * 100)}%`}
        </AppText>
      </View>
      <ProgressBar value={ratio} accessibilityLabel={`Today’s progress: ${summary}`} />
      <AppText variant="caption" tone="secondary">
        {summary}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.xs },
});
