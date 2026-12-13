import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useChat } from '@/chat/ChatContext';
import { QUICK_ACTIONS, type ChatMessage } from '@/chat/provider';
import { Button } from '@/components/ui';
import { MIN_TOUCH, colors, radius, spacing } from '@/theme';

function closeChat() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.role === 'user';
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <Text selectable style={[styles.bubbleText, mine && { color: colors.primaryText }]}>
        {message.text}
      </Text>
    </View>
  );
}

export default function ChatScreen() {
  const { messages, isTyping, send } = useChat();
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const canSend = input.trim().length > 0 && !isTyping;

  function submit() {
    if (!canSend) return;
    send(input);
    setInput('');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Kinevo Assistant',
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Close assistant" onPress={closeChat} style={styles.close}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.banner} accessibilityRole="summary">
          <Text style={styles.bannerText}>
            Demo assistant: no real AI is connected. Replies are pre-written examples.
          </Text>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(message) => message.id}
          renderItem={({ item }) => <Bubble message={item} />}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isTyping ? (
              <View style={styles.typing} accessibilityLiveRegion="polite">
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.typingText}>Assistant is typing…</Text>
              </View>
            ) : undefined
          }
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action}
              accessibilityRole="button"
              accessibilityLabel={`Suggestion: ${action}`}
              onPress={() => setInput(action)}
              style={styles.chip}
            >
              <Text style={styles.chipText}>{action}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask your assistant…"
            placeholderTextColor={colors.muted}
            accessibilityLabel="Message"
            returnKeyType="send"
            onSubmitEditing={submit}
          />
          <View style={styles.send}>
            <Button label="Send" onPress={submit} disabled={!canSend} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  banner: { backgroundColor: colors.primarySoft, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  bannerText: { color: colors.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  list: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  bubble: { maxWidth: '85%', padding: spacing.md, borderRadius: radius.md },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, color: colors.text, lineHeight: 21 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  typingText: { color: colors.muted, fontSize: 13 },
  // Without this the horizontal list stretches to fill the remaining height.
  chipsScroll: { flexGrow: 0, flexShrink: 0 },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.card,
  },
  chipText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, paddingTop: spacing.xs },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH + 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  send: { minWidth: 88 },
  close: { minHeight: MIN_TOUCH, minWidth: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.sm },
  closeText: { color: colors.primary, fontWeight: '700', fontSize: 16 },
});
