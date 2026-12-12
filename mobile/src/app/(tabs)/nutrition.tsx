import { StyleSheet, Text, View } from 'react-native';

import { useNutritionPlans } from '@/api/hooks';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyView, Heading, Muted, QueryState, Title } from '@/components/ui';
import { humanize } from '@/format';
import { colors, spacing } from '@/theme';

export default function NutritionScreen() {
  const plans = useNutritionPlans();

  return (
    <Screen onRefresh={() => void plans.refetch()} refreshing={plans.isRefetching}>
      <Title>Nutrition</Title>
      <QueryState query={plans}>
        {(data) =>
          data.length === 0 ? (
            <EmptyView title="No plans yet" message="Check back soon." />
          ) : (
            <>
              {data.map((plan) => (
                <Card key={plan.id}>
                  <Heading>{plan.name}</Heading>
                  <Text style={styles.total}>{plan.total_calories} kcal</Text>
                  {plan.items.map((item) => (
                    <View key={item.id} style={styles.item}>
                      <View style={styles.itemHeader}>
                        <Text style={styles.itemTitle}>{item.title}</Text>
                        <Text style={styles.calories}>{item.calories} kcal</Text>
                      </View>
                      <Muted>{item.description}</Muted>
                      <Badge label={humanize(item.goal)} />
                    </View>
                  ))}
                </Card>
              ))}
            </>
          )
        }
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  total: { fontSize: 22, fontWeight: '800', color: colors.primary },
  item: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  itemTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  calories: { fontWeight: '600', color: colors.muted },
});
