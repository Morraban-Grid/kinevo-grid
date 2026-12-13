import { useWorkouts, useRecentSessions } from '@/api/hooks';
import { Screen } from '@/components/Screen';
import { WorkoutCard } from '@/components/WorkoutCard';
import { EmptyView, QueryState, Title } from '@/components/ui';

const GOAL_SESSIONS = 5;

export default function WorkoutsScreen() {
  const workouts = useWorkouts();
  const sessions = useRecentSessions(20);

  const percentFor = (title: string) => {
    const done = (sessions.data ?? []).filter((s) => s.workout_title === title).length;
    return Math.min(100, Math.round((done / GOAL_SESSIONS) * 100));
  };

  return (
    <Screen onRefresh={() => void workouts.refetch()} refreshing={workouts.isRefetching}>
      <Title>Workouts</Title>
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
    </Screen>
  );
}
