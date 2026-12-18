/**
 * iOS "Today" home-screen widget.
 *
 * Kind: (3) native-backed: expo-widgets generates a WidgetKit extension target
 * (config plugin); this layout is rendered there as real SwiftUI by
 * @expo/ui/swift-ui. Not hand-written Swift on purpose: Expo ships this, and
 * the spec says no custom native code where a maintained module exists.
 *
 * HOW THIS FUNCTION RUNS (read before editing):
 * babel-preset-expo's widgets plugin sees the `'widget'` directive and replaces
 * the function with its SOURCE STRING at build time. That string is executed in
 * a separate, tiny JS runtime inside the widget extension, not in the app. So
 * inside the function you may use only:
 *   - its parameters (props, environment) and its own local constants
 *   - @expo/ui/swift-ui components and modifiers
 * No hooks, no app imports (theme, utils), no module-level constants, no async.
 * The imports at the top exist for TypeScript; the extension provides the
 * component implementations by name.
 *
 * Data comes in through `props` (TodayWidgetProps) from the timeline JS builds
 * in todayTimeline.ts; the widget itself makes no decisions about dates.
 */
import { HStack, Image, Link, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, lineLimit, padding, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { TodayWidgetProps } from './todayTimeline';

function TodayWidgetLayout(props: TodayWidgetProps, environment: WidgetEnvironment) {
  'widget';
  const family = environment.widgetFamily ?? 'systemMedium';
  const maxRows = family === 'systemSmall' ? 3 : family === 'systemLarge' ? 8 : 4;
  // Links inside a widget work in medium/large; small widgets open one URL (widgetURL).
  const rowLinks = family !== 'systemSmall';
  const rows = props.rows.slice(0, maxRows);
  const summary =
    props.total === 0
      ? 'All clear'
      : `${props.total} ${props.total === 1 ? 'task' : 'tasks'}` + (props.overdueCount > 0 ? ` · ${props.overdueCount} overdue` : '');

  const row = (r: TodayWidgetProps['rows'][number]) => {
    const content = (
      <HStack spacing={8}>
        <Image systemName={r.overdue ? 'exclamationmark.circle.fill' : 'circle'} size={13} color={r.overdue ? 'red' : 'indigo'} />
        <Text modifiers={[font({ textStyle: 'subheadline' }), lineLimit(1)]}>{r.title}</Text>
        <Spacer />
        <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle(r.overdue ? 'red' : 'secondary'), lineLimit(1)]}>
          {r.label}
        </Text>
      </HStack>
    );
    return rowLinks ? (
      <Link key={r.id} destination={`taskflow://task/${encodeURIComponent(r.id)}`}>
        {content}
      </Link>
    ) : (
      content
    );
  };

  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[
        // iOS 17+ requires the widget background to be declared this way
        // (it also enables the system's tinted/clear Home Screen styles).
        containerBackground({ type: 'hierarchical', style: 'quinary' }, 'widget'),
        widgetURL('taskflow://'),
      ]}
    >
      <HStack>
        <VStack alignment="leading" spacing={0}>
          <Text modifiers={[font({ textStyle: 'headline' })]}>Today</Text>
          <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}>{summary}</Text>
        </VStack>
        <Spacer />
        {rowLinks ? (
          <Link destination="taskflow://task/new">
            <Image systemName="plus.circle.fill" size={26} color="indigo" />
          </Link>
        ) : null}
      </HStack>
      {rows.length === 0 ? (
        <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle('secondary'), padding({ top: 6 })]}>
          Nothing left for today
        </Text>
      ) : (
        rows.map(row)
      )}
      <Spacer />
    </VStack>
  );
}

/** Must match `name` in the expo-widgets plugin config (app.json). */
export const todayWidget = createWidget<TodayWidgetProps>('TodayWidget', TodayWidgetLayout, {
  rows: [],
  total: 0,
  overdueCount: 0,
});
