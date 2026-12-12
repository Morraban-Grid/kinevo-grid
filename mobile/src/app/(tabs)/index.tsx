import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useWeeklyStats } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/Screen';
import { Button, Card, Heading, Muted, QueryState, Title } from '@/components/ui';
import { emailName, formatMinutes } from '@/format';
import { colors, spacing } from '@/theme';

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Muted>{label}</Muted>
    </Card>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const stats = useWeeklyStats();
  const queryClient = useQueryClient();

  return (
    <Screen onRefresh={() => void queryClient.invalidateQueries({ queryKey: ['stats'] })} refreshing={stats.isRefetching}>
      <View>
        <Muted>Welcome back</Muted>
        <Title>{user ? emailName(user.email) : 'Athlete'}</Title>
      </View>

      <QueryState query={stats}>
        {(data) => {
          const today = data.days[data.days.length - 1];
          const { summary } = data;
          return (
            <>
              <View style={styles.row}>
                <Metric label="Today" value={formatMinutes(today?.minutes_trained ?? 0)} />
                <Metric label="Day streak" value={String(summary.current_streak_days)} />
              </View>
              <Card>
                <Heading>This week</Heading>
                <Text style={styles.week}>
                  {summary.total_workouts} {summary.total_workouts === 1 ? 'workout' : 'workouts'} ·{' '}
                  {formatMinutes(summary.total_minutes)}
                </Text>
                <Muted>
                  {summary.total_workouts === 0
                    ? 'No workouts yet this week. Start with something short!'
                    : 'Nice rhythm. Keep it consistent.'}
                </Muted>
              </Card>
            </>
          );
        }}
      </QueryState>

      <Button label="Browse workouts" onPress={() => router.push('/workouts')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  metric: { flex: 1, alignItems: 'flex-start' },
  metricValue: { fontSize: 26, fontWeight: '800', color: colors.primary },
  week: { fontSize: 20, fontWeight: '700', color: colors.text },
});
