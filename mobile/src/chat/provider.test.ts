/** @jest-environment node */
import { QUICK_ACTIONS, createDemoProvider } from './provider';

describe('demo chat provider', () => {
  const provider = createDemoProvider({ delayMs: 0 });

  // AC1
  it('answers each quick action with a matching reply', async () => {
    const [workout, recovery, dinner] = await Promise.all(QUICK_ACTIONS.map((q) => provider.reply(q)));
    expect(workout).toMatch(/30-minute plan/);
    expect(recovery).toMatch(/recovery/);
    expect(dinner).toMatch(/salmon/);
  });

  it('matches keywords case-insensitively', async () => {
    expect(await provider.reply('Show me my STATS')).toMatch(/Stats tab/);
  });

  it('rotates fallback replies for unknown prompts', async () => {
    const fresh = createDemoProvider({ delayMs: 0 });
    const first = await fresh.reply('blah');
    const second = await fresh.reply('blah');
    const third = await fresh.reply('blah');
    const fourth = await fresh.reply('blah');
    expect(new Set([first, second, third]).size).toBe(3);
    expect(fourth).toBe(first);
  });

  it('does not consume a fallback when a keyword matches', async () => {
    const fresh = createDemoProvider({ delayMs: 0 });
    const first = await fresh.reply('blah');
    await fresh.reply('I need a workout');
    const second = await fresh.reply('blah');
    expect(second).not.toBe(first);
  });

  it('waits for the configured delay', async () => {
    jest.useFakeTimers();
    try {
      const slow = createDemoProvider({ delayMs: 500 });
      let done = false;
      const pending = slow.reply('workout').then(() => {
        done = true;
      });
      await jest.advanceTimersByTimeAsync(499);
      expect(done).toBe(false);
      await jest.advanceTimersByTimeAsync(1);
      await pending;
      expect(done).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });
});
