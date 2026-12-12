import { useQueryClient } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { useRecentSessions, useWeeklyStats } from '@/api/hooks';
import { BarChart } from '@/components/BarChart';
import { Screen } from '@/components/Screen';
import { Card, EmptyView, Heading, Muted, QueryState, Title } from '@/components/ui';
import { formatDateTime, formatMinutes, weekdayLabel } from '@/format';
import { colors, spacing } from '@/theme';

export default function StatsScreen() {
  const stats = useWeeklyStats();
  const sessions = useRecentSessions(5);
  const queryClient = useQueryClient();

  return (
    <Screen
      onRefresh={() => {
        void queryClient.invalidateQueries({ queryKey: ['stats'] });
        void queryClient.invalidateQueries({ queryKey: ['sessions'] });
      }}
      refreshing={stats.isRefetching || sessions.isRefetching}
    >
      <Title>Statistics</Title>

      <QueryState query={stats}>
        {(data) => (
          <>
            <Card>
              <Heading>Minutes trained, last 7 days</Heading>
              <BarChart
                unit="minutes"
                data={data.days.map((day) => ({ label: weekdayLabel(day.date), value: day.minutes_trained }))}
              />
            </Card>
            <View style={styles.row}>
              <Card style={styles.cell}>
                <Text style={styles.value}>{data.summary.total_workouts}</Text>
                <Muted>Workouts</Muted>
              </Card>
              <Card style={styles.cell}>
                <Text style={styles.value}>{formatMinutes(data.summary.total_minutes)}</Text>
                <Muted>Total time</Muted>
              </Card>
              <Card style={styles.cell}>
                <Text style={styles.value}>{data.summary.current_streak_days}</Text>
                <Muted>Day streak</Muted>
              </Card>
            </View>
          </>
        )}
      </QueryState>

      <Heading>Recent sessions</Heading>
      <QueryState query={sessions}>
        {(data) =>
          data.length === 0 ? (
            <EmptyView title="No sessions yet" message="Complete a workout and it will show up here." />
          ) : (
            <Card>
              {data.map((session) => (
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
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1 },
  value: { fontSize: 20, fontWeight: '800', color: colors.primary },
  session: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  sessionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  sessionMinutes: { fontWeight: '700', color: colors.primary },
});
