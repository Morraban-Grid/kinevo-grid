import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/theme';

export interface Bar {
  label: string;
  value: number;
}

const CHART_HEIGHT = 140;

/** Minimal bar chart built from Views, so it looks the same on iOS, Android and web. */
export function BarChart({ data, unit }: { data: Bar[]; unit: string }) {
  const max = Math.max(1, ...data.map((bar) => bar.value));
  const summary = data.map((bar) => `${bar.label}: ${bar.value} ${unit}`).join(', ');

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Bar chart. ${summary}`} style={styles.row}>
      {data.map((bar) => (
        <View key={bar.label} style={styles.column}>
          <Text style={styles.value}>{bar.value > 0 ? bar.value : ''}</Text>
          <View style={styles.track}>
            <View
              style={[
                styles.bar,
                { height: Math.max(bar.value > 0 ? 6 : 2, (bar.value / max) * CHART_HEIGHT) },
                bar.value === 0 && styles.barEmpty,
              ]}
            />
          </View>
          <Text style={styles.label}>{bar.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: { height: CHART_HEIGHT, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  bar: { width: '70%', backgroundColor: colors.primary, borderRadius: 6 },
  barEmpty: { backgroundColor: colors.border },
  value: { fontSize: 11, color: colors.muted, height: 14 },
  label: { fontSize: 12, color: colors.muted },
});
