import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';

import { colors } from '@/theme';

/** Floating button that opens the assistant. Rendered by the tabs layout. */
export function ChatFab() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open AI assistant"
      onPress={() => router.push('/chat')}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Text style={styles.label}>AI</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 76,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  pressed: { opacity: 0.8 },
  label: { color: colors.primary, fontWeight: '800', fontSize: 16 },
});
