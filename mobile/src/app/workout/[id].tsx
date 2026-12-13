import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';

import { useCompleteWorkout, useWorkout } from '@/api/hooks';
import { Screen } from '@/components/Screen';
import { Badge, Button, Card, Heading, Muted, QueryState, Title } from '@/components/ui';
import { formatMinutes, humanize } from '@/format';
import { colors, spacing } from '@/theme';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workout = useWorkout(id);
  const complete = useCompleteWorkout();

  return (
    <Screen>
      <QueryState query={workout}>
        {(data) => (
          <>
            <Badge label={humanize(data.level)} />
            <Title>{data.title}</Title>
            <Muted>{data.description}</Muted>

            <Card tone="gray">
              <Heading>Exercises · {formatMinutes(data.total_duration_minutes)}</Heading>
              {data.exercises.map((exercise, index) => (
                <View key={exercise.id} style={styles.exercise}>
                  <Text style={styles.index}>{index + 1}</Text>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Muted>{formatMinutes(exercise.duration_minutes)}</Muted>
                </View>
              ))}
            </Card>

            {complete.isSuccess ? (
              <Text accessibilityLiveRegion="polite" style={styles.success}>
                Workout logged: {formatMinutes(complete.data.duration_minutes)}. Great job!
              </Text>
            ) : null}
            {complete.error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {complete.error.message}
              </Text>
            ) : null}

            <Button
              label="Complete workout"
              loading={complete.isPending}
              onPress={() => complete.mutate(data.id)}
            />
          </>
        )}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  exercise: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 36 },
  index: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    backgroundColor: colors.primary,
  },
  exerciseName: { flex: 1, fontSize: 16, color: colors.text },
  success: { color: colors.limeText, backgroundColor: colors.lime, padding: spacing.md, borderRadius: 20, overflow: 'hidden', fontWeight: '700' },
  error: { color: colors.danger },
});
