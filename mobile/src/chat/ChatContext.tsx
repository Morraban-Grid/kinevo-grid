import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/auth/AuthProvider';

import { createDemoProvider, type ChatMessage, type ChatProvider as ChatBackend } from './provider';

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm the Kinevo demo assistant. Ask me about workouts, recovery or nutrition.",
};

interface ChatContextValue {
  messages: ChatMessage[];
  isTyping: boolean;
  send(text: string): void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

let idCounter = 0;
const nextId = () => `m${Date.now()}-${(idCounter += 1)}`;

const defaultProvider = createDemoProvider();

/** Keeps the conversation in memory. It is cleared when the user signs out. */
export function ChatProvider({ children, provider = defaultProvider }: { children: ReactNode; provider?: ChatBackend }) {
  const { status } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [isTyping, setIsTyping] = useState(false);
  const pending = useRef(false);
  // Incremented on reset so a late reply never lands in the next user's conversation.
  const epoch = useRef(0);

  useEffect(() => {
    if (status === 'signedIn') return;
    epoch.current += 1;
    pending.current = false;
    setIsTyping(false);
    setMessages([WELCOME]);
  }, [status]);

  const send = useCallback(
    (text: string) => {
      const prompt = text.trim();
      if (!prompt || pending.current) return;

      pending.current = true;
      setIsTyping(true);
      const startedIn = epoch.current;
      setMessages((current) => [...current, { id: nextId(), role: 'user', text: prompt }]);

      provider
        .reply(prompt)
        .catch(() => 'Sorry, something went wrong. Please try again.')
        .then((answer) => {
          if (startedIn !== epoch.current) return;
          setMessages((current) => [...current, { id: nextId(), role: 'assistant', text: answer }]);
          pending.current = false;
          setIsTyping(false);
        });
    },
    [provider],
  );

  const value = useMemo(() => ({ messages, isTyping, send }), [messages, isTyping, send]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used inside <ChatProvider>');
  return context;
}
