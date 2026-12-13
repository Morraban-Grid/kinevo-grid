import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';

import type { Workout } from '@/api/client';
import { Card } from '@/components/ui';
import { colors, shadow } from '@/theme';

/** Workout tile: title, blurb, progress bar and a black play button. */
export function WorkoutCard({ workout, percent, filled }: { workout: Workout; percent: number; filled: boolean }) {
  const open = () => router.push({ pathname: '/workout/[id]', params: { id: workout.id } });
  return (
    <Card tone={filled ? 'gray' : 'default'} bordered={!filled} style={styles.card}>
      <View style={styles.body}>
        <Text style={styles.title}>{workout.title}</Text>
        <Text numberOfLines={2} style={styles.desc}>
          {workout.description}
        </Text>
        <View style={styles.progressRow}>
          <View accessible accessibilityRole="progressbar" accessibilityLabel={`Progress ${percent}%`} style={styles.track}>
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${workout.title}`}
        onPress={open}
        style={({ pressed }) => [styles.play, shadow('#000000', 1.6), pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="play" size={26} color={colors.primary} style={{ marginLeft: 3 }} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  body: { flex: 1, gap: 6 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  desc: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.ink, overflow: 'hidden' },
  fill: { height: 5, backgroundColor: colors.primary, borderRadius: 3 },
  percent: { fontSize: 12, fontWeight: '800', color: colors.text, minWidth: 32, textAlign: 'right' },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
