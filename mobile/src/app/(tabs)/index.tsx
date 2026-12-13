import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';

import { useNutritionPlans, useRecentSessions, useWeeklyStats } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/Screen';
import { Card, GradientFill, Muted, QueryState } from '@/components/ui';
import { Glass, HeartEcg, ProgressRing } from '@/components/illustrations';
import { emailName, formatMinutes, weekdayLabel } from '@/format';
import { colors, gradients, radius, shadow, spacing } from '@/theme';

const DAY_GOAL_MINUTES = 60;
const WEEK_GOAL_WORKOUTS = 5;

/** ISO date shifted by `offset` days (UTC, like the API). */
function shiftDate(iso: string, offset: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

function DayStrip({ days }: { days: { date: string; minutes_trained: number }[] }) {
  const today = days[days.length - 1]?.date ?? new Date().toISOString().slice(0, 10);
  const dates = Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 1)); // yesterday, today, +5
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip} style={styles.stripScroll}>
      {dates.map((date) => {
        const active = date === today;
        return (
          <View
            key={date}
            accessible
            accessibilityLabel={`${weekdayLabel(date)} ${Number(date.slice(8, 10))}${active ? ', today' : ''}`}
            style={[styles.day, shadow(active ? '#E8572A' : '#1B2230', active ? 1.6 : 0.6), !active && { backgroundColor: colors.tile }]}
          >
            {active ? (
              <View style={styles.dayClip}>
                <GradientFill colors={gradients.orange} />
              </View>
            ) : null}
            <Text style={[styles.dayName, active && styles.onColor]}>{weekdayLabel(date)}</Text>
            <Text style={[styles.dayNumber, active && styles.onColor]}>{Number(date.slice(8, 10))}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const stats = useWeeklyStats();
  const plans = useNutritionPlans();
  const sessions = useRecentSessions(1);
  const queryClient = useQueryClient();
  const name = user ? emailName(user.email) : 'Athlete';
  const plan = plans.data?.[0];
  const last = sessions.data?.[0];

  return (
    <Screen
      onRefresh={() => {
        void queryClient.invalidateQueries({ queryKey: ['stats'] });
        void queryClient.invalidateQueries({ queryKey: ['sessions'] });
      }}
      refreshing={stats.isRefetching}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={styles.hello}>
            Hello, {name}
          </Text>
          <Muted>How do you feel today?</Muted>
        </View>
        <View accessible accessibilityLabel={`Profile of ${name}`} style={[styles.avatar, shadow('#1F4FD8', 1.4)]}>
          <Ionicons name="person" size={26} color="#FFFFFF" />
        </View>
      </View>

      <QueryState query={stats}>
        {(data) => {
          const today = data.days[data.days.length - 1];
          const todayMinutes = today?.minutes_trained ?? 0;
          const { summary } = data;
          const level = summary.total_workouts / WEEK_GOAL_WORKOUTS;
          return (
            <>
              <DayStrip days={data.days} />

              <View style={styles.grid}>
                <View style={styles.col}>
                  <Card tone="orange" style={styles.tall150}>
                    <Text style={styles.tileTitleLight}>Today</Text>
                    <View style={styles.center}>
                      <View>
                        <ProgressRing progress={todayMinutes / DAY_GOAL_MINUTES} size={96} />
                        <View style={styles.ringLabel} pointerEvents="none">
                          <Text style={styles.ringValue}>{todayMinutes}</Text>
                          <Text style={styles.ringUnit}>min</Text>
                        </View>
                      </View>
                    </View>
                  </Card>
                  <Card tone="gray" style={styles.tall150}>
                    <Text style={styles.tileTitle}>Workouts</Text>
                    <View style={styles.center}>
                      <View>
                        <HeartEcg width={128} />
                        <View style={styles.heartLabel} pointerEvents="none">
                          <Text style={styles.heartValue}>{summary.total_workouts}</Text>
                          <Text style={styles.heartUnit}>total</Text>
                        </View>
                      </View>
                    </View>
                  </Card>
                </View>

                <View style={styles.col}>
                  <Card tone="gray" style={styles.short}>
                    <View style={styles.inline}>
                      <Text style={styles.tileTitle}>Streak</Text>
                      <Text style={styles.big}>
                        {summary.current_streak_days}
                        <Text style={styles.unit}> {summary.current_streak_days === 1 ? 'day' : 'days'}</Text>
                      </Text>
                    </View>
                  </Card>
                  <Card tone="blue" style={styles.water}>
                    <Text style={styles.tileTitleLight}>Weekly goal</Text>
                    <View style={styles.center}>
                      <View>
                        <Glass level={level} width={118} />
                        <View style={styles.glassLabel} pointerEvents="none">
                          <Text style={styles.glassValue}>
                            {summary.total_workouts}/{WEEK_GOAL_WORKOUTS}
                          </Text>
                          <Text style={styles.glassUnit}>workouts</Text>
                        </View>
                      </View>
                    </View>
                  </Card>
                </View>
              </View>

              <Card tone="gray" style={styles.row64}>
                <View style={styles.inline}>
                  <Text style={styles.tileTitle}>Total time</Text>
                  <View style={styles.inlineEnd}>
                    <Ionicons name="barbell" size={30} color={colors.ink} />
                    <Text style={styles.big}>{formatMinutes(summary.total_minutes)}</Text>
                  </View>
                </View>
              </Card>

              <View style={styles.bottomRow}>
                <Card tone="gray" style={styles.bottomTile}>
                  <View style={styles.stack}>
                    <Text style={styles.tileTitle}>Plan</Text>
                    <Text style={styles.big}>
                      {plan ? plan.total_calories : '—'}
                      <Text style={styles.unit}> kcal</Text>
                    </Text>
                  </View>
                </Card>
                <Card tone="lime" style={styles.bottomTile}>
                  <View style={styles.stack}>
                    <Text numberOfLines={1} style={styles.tileTitleLime}>
                      {last ? last.workout_title : 'Rest'}
                    </Text>
                    <Text style={styles.bigLime}>
                      {last ? last.duration_minutes : 0}
                      <Text style={styles.unitLime}> min</Text>
                    </Text>
                  </View>
                </Card>
              </View>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hello: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  stripScroll: { marginHorizontal: -spacing.md - 4, flexGrow: 0, marginBottom: -16 },
  strip: { gap: 10, paddingHorizontal: spacing.md + 4, paddingTop: 8, paddingBottom: 30 },
  day: { width: 56, height: 78, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dayClip: { ...StyleSheet.absoluteFill, borderRadius: 18, overflow: 'hidden' },
  dayName: { fontSize: 12, fontWeight: '600', color: colors.muted },
  dayNumber: { fontSize: 20, fontWeight: '800', color: colors.text },
  onColor: { color: '#FFFFFF' },
  grid: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  col: { flex: 1, gap: 14 },
  tall150: { height: 176, padding: 14 },
  short: { height: 66, padding: 14, justifyContent: 'center' },
  water: { height: 286, padding: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tileTitleLight: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  tileTitle: { fontSize: 15, fontWeight: '600', color: colors.muted },
  tileTitleLime: { fontSize: 15, fontWeight: '700', color: colors.limeText },
  inline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stack: { gap: 2 },
  inlineEnd: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  big: { fontSize: 20, fontWeight: '800', color: colors.text },
  unit: { fontSize: 11, fontWeight: '500', color: colors.muted },
  bigLime: { fontSize: 20, fontWeight: '800', color: colors.limeText },
  unitLime: { fontSize: 11, fontWeight: '500', color: '#3F5F14' },
  ringLabel: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  ringValue: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', lineHeight: 22 },
  ringUnit: { fontSize: 11, color: '#FFFFFF' },
  heartLabel: { position: 'absolute', left: 0, right: 0, top: 58, alignItems: 'center' },
  heartValue: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', lineHeight: 26 },
  heartUnit: { fontSize: 11, fontWeight: '500', color: '#FFFFFF' },
  glassLabel: { position: 'absolute', left: 0, right: 0, top: 34, alignItems: 'center' },
  glassValue: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  glassUnit: { fontSize: 10, color: '#FFFFFF' },
  row64: { height: 72, padding: spacing.md, justifyContent: 'center' },
  bottomRow: { flexDirection: 'row', gap: 14 },
  bottomTile: { flex: 1, height: 84, padding: 14, justifyContent: 'center', borderRadius: radius.lg },
});
