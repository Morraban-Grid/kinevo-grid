export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
}

/**
 * The seam between the chat UI and whatever produces answers.
 * Today it is a demo; a real agent would implement this same interface.
 */
export interface ChatProvider {
  reply(prompt: string): Promise<string>;
}

export const QUICK_ACTIONS = [
  'Design a 30-minute workout for today',
  'How can I improve recovery this week?',
  'Give me a high-protein dinner idea',
] as const;

const RULES: { keywords: string[]; reply: string }[] = [
  {
    keywords: ['workout', 'exercise', 'training'],
    reply:
      "Here's a simple 30-minute plan: 5 minutes of mobility, 20 minutes of strength circuits (squats, push-ups, planks) and 5 minutes of stretching.",
  },
  {
    keywords: ['recover', 'sleep', 'rest', 'sore'],
    reply:
      'For better recovery this week: aim for 7–8 hours of sleep, keep one lighter day, and add a 10-minute mobility session after hard workouts.',
  },
  {
    keywords: ['dinner', 'protein', 'meal', 'nutrition', 'food', 'eat'],
    reply:
      "Try grilled salmon with sweet potato and greens. It's rich in protein and omega-3, and it keeps you full after training.",
  },
  {
    keywords: ['streak', 'progress', 'stats', 'statistics'],
    reply: "You're building momentum. Open the Stats tab to see your weekly minutes and your current streak.",
  },
];

const FALLBACKS = [
  "That's a great question! In the full version, I'll answer it using your own training data.",
  "I'm only a demo for now, but this is where personalised advice will appear.",
  'Good thinking. Try one of the suggested questions to see an example answer.',
];

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Pre-written answers chosen by keyword. No AI involved. */
export function createDemoProvider({ delayMs = 900 }: { delayMs?: number } = {}): ChatProvider {
  let fallbackIndex = 0;
  return {
    async reply(prompt) {
      await sleep(delayMs);
      const text = prompt.toLowerCase();
      const rule = RULES.find((r) => r.keywords.some((keyword) => text.includes(keyword)));
      if (rule) return rule.reply;
      const reply = FALLBACKS[fallbackIndex % FALLBACKS.length]!;
      fallbackIndex += 1;
      return reply;
    },
  };
}
