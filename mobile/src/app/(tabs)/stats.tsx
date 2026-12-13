import { useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';

import { useRecentSessions, useWeeklyStats, useWorkouts } from '@/api/hooks';
import { LineChart } from '@/components/LineChart';
import { Screen } from '@/components/Screen';
import { WorkoutCard } from '@/components/WorkoutCard';
import { Card, EmptyView, Heading, Muted, QueryState } from '@/components/ui';
import { formatDateTime, formatMinutes, weekdayLabel } from '@/format';
import { colors, spacing } from '@/theme';

/** Moving average over 3 days, used as the soft companion line of the chart. */
function movingAverage(values: number[]): number[] {
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i - 1), i + 2);
    return window.reduce((a, b) => a + b, 0) / window.length;
  });
}

const GOAL_SESSIONS = 5;

export default function StatsScreen() {
  const stats = useWeeklyStats();
  const sessions = useRecentSessions(20);
  const workouts = useWorkouts();
  const queryClient = useQueryClient();

  const percentFor = (title: string) => {
    const done = (sessions.data ?? []).filter((s) => s.workout_title === title).length;
    return Math.min(100, Math.round((done / GOAL_SESSIONS) * 100));
  };

  return (
    <Screen
      onRefresh={() => {
        void queryClient.invalidateQueries({ queryKey: ['stats'] });
        void queryClient.invalidateQueries({ queryKey: ['sessions'] });
      }}
      refreshing={stats.isRefetching || sessions.isRefetching}
    >
      <Text accessibilityRole="header" style={styles.screenTitle}>
        Statistics
      </Text>

      <QueryState query={stats}>
        {(data) => {
          const minutes = data.days.map((d) => d.minutes_trained);
          const { summary } = data;
          const today = minutes[minutes.length - 1] ?? 0;
          return (
            <>
              <View style={styles.top}>
                <View>
                  <Muted>Workouts</Muted>
                  <Text style={styles.topValue}>{summary.total_workouts}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Muted>Time</Muted>
                  <Text style={styles.topValue}>
                    {summary.total_minutes}
                    <Text style={styles.topUnit}> min</Text>
                  </Text>
                </View>
              </View>

              <LineChart
                data={minutes}
                secondary={movingAverage(minutes)}
                label={`Minutes trained, last 7 days. ${data.days
                  .map((d) => `${weekdayLabel(d.date)}: ${d.minutes_trained} minutes`)
                  .join(', ')}`}
              />

              <Card tone="orange" style={styles.pill}>
                <View style={styles.pillCell}>
                  <Muted>Today</Muted>
                  <Text style={styles.pillValue}>
                    {today}
                    <Text style={styles.pillUnit}> min</Text>
                  </Text>
                </View>
                <View style={styles.pillCell}>
                  <Muted>Streak</Muted>
                  <Text style={styles.pillValue}>
                    {summary.current_streak_days}
                    <Text style={styles.pillUnit}> d</Text>
                  </Text>
                </View>
                <View style={styles.pillCell}>
                  <Muted>Per day</Muted>
                  <Text style={styles.pillValue}>
                    {Math.round(summary.total_minutes / Math.max(1, data.days.length))}
                    <Text style={styles.pillUnit}> min</Text>
                  </Text>
                </View>
              </Card>
            </>
          );
        }}
      </QueryState>

      <QueryState query={workouts}>
        {(data) =>
          data.length === 0 ? (
            <EmptyView title="No workouts yet" message="Check back soon." />
          ) : (
            <>
              {data.map((workout, index) => (
                <WorkoutCard key={workout.id} workout={workout} percent={percentFor(workout.title)} filled={index % 2 === 0} />
              ))}
            </>
          )
        }
      </QueryState>

      <Heading>Recent sessions</Heading>
      <QueryState query={sessions}>
        {(data) =>
          data.length === 0 ? (
            <EmptyView title="No sessions yet" message="Complete a workout and it will show up here." />
          ) : (
            <Card tone="gray">
              {data.slice(0, 5).map((session) => (
                <View key={session.id} style={styles.session}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sessionTitle}>{session.workout_title}</Text>
                    <Muted>{formatDateTime(session.completed_at)}</Muted>
                  </View>
                  <Text style={styles.sessionMinutes}>{formatMinutes(session.duration_minutes)}</Text>
                </View>
              ))}
            </Card>
          )
        }
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenTitle: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  topValue: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  topUnit: { fontSize: 14, fontWeight: '500', color: colors.muted },
  pill: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 18, paddingHorizontal: 22, borderRadius: 24 },
  pillCell: { alignItems: 'center', gap: 2 },
  pillValue: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  pillUnit: { fontSize: 12, fontWeight: '500', color: '#FFEBDD' },
  session: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  sessionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  sessionMinutes: { fontWeight: '700', color: colors.accentText },
});
