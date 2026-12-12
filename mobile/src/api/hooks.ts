import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, unwrap } from './client';

export function useWorkouts() {
  return useQuery({ queryKey: ['workouts'], queryFn: () => unwrap(api.GET('/workouts')) });
}

export function useWorkout(id: string) {
  return useQuery({
    queryKey: ['workouts', id],
    queryFn: () => unwrap(api.GET('/workouts/{id}', { params: { path: { id } } })),
  });
}

export function useWeeklyStats() {
  return useQuery({ queryKey: ['stats', 'weekly'], queryFn: () => unwrap(api.GET('/stats/weekly')) });
}

export function useRecentSessions(limit = 5) {
  return useQuery({
    queryKey: ['sessions', limit],
    queryFn: () => unwrap(api.GET('/sessions', { params: { query: { limit } } })),
  });
}

export function useNutritionPlans() {
  return useQuery({ queryKey: ['nutrition'], queryFn: () => unwrap(api.GET('/nutrition/plans')) });
}

/** Logs a completed workout and refreshes everything derived from sessions (R7). */
export function useCompleteWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workoutId: string) =>
      unwrap(api.POST('/sessions', { body: { workout_id: workoutId } })),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
        queryClient.invalidateQueries({ queryKey: ['sessions'] }),
      ]);
    },
  });
}
