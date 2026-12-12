import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useWorkouts } from '@/api/hooks';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyView, Heading, Muted, QueryState, Title } from '@/components/ui';
import { formatMinutes, humanize } from '@/format';
import { colors, spacing } from '@/theme';

export default function WorkoutsScreen() {
  const workouts = useWorkouts();

  return (
    <Screen onRefresh={() => void workouts.refetch()} refreshing={workouts.isRefetching}>
      <Title>Workouts</Title>
      <QueryState query={workouts}>
        {(data) =>
          data.length === 0 ? (
            <EmptyView title="No workouts yet" message="Check back soon." />
          ) : (
            <>
              {data.map((workout) => (
                <Pressable
                  key={workout.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${workout.title}, ${humanize(workout.level)}, ${formatMinutes(workout.total_duration_minutes)}`}
                  onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}
                >
                  <Card>
                    <Badge label={humanize(workout.level)} />
                    <Heading>{workout.title}</Heading>
                    <Muted>{workout.description}</Muted>
                    <Text style={styles.meta}>
                      {formatMinutes(workout.total_duration_minutes)} · {workout.exercises.length} exercises
                    </Text>
                  </Card>
                </Pressable>
              ))}
            </>
          )
        }
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { marginTop: spacing.xs, fontWeight: '600', color: colors.primary },
});
