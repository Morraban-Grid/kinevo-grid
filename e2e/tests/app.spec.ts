import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const SHOTS = path.resolve(__dirname, '../../docs/screenshots');
const shoot = async (page: Page, name: string) => {
  if (process.env.SCREENSHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};

const uniqueEmail = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
const TOKENS_KEY = 'kinevo.tokens';

const HOME_MARKER = /^Hello, /;
const openWorkout = (page: Page, title: string) => page.getByRole('button', { name: `Open ${title}` }).first();

async function signUp(page: Page, email: string) {
  await page.goto('/');
  await page.getByText("Don't have an account? Sign up").click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('correct-horse');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(HOME_MARKER)).toBeVisible();
}

test('full user journey: register, persist, train, refresh token, log out', async ({ page }) => {
  // A friendlier name keeps the README screenshots presentable.
  const email = process.env.SCREENSHOTS
    ? `alex${100 + Math.floor(Math.random() * 900)}@example.com`
    : uniqueEmail('journey');

  await test.step('login screen renders', async () => {
    await page.goto('/');
    await expect(page.getByText('Welcome back').first()).toBeVisible({ timeout: 90_000 });
    await shoot(page, 'login');
    // Chat AC3: the assistant button is not shown on the login screen.
    await expect(page.getByRole('button', { name: 'Open AI assistant' })).toHaveCount(0);
  });

  await test.step('AC1: registering lands on Home', async () => {
    await page.getByText("Don't have an account? Sign up").click();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('correct-horse');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText(HOME_MARKER)).toBeVisible();
    await expect(page.getByText(email.split('@')[0]!)).toBeVisible();
  });

  await test.step('AC2: the session survives a reload', async () => {
    await page.reload();
    await expect(page.getByText(HOME_MARKER)).toBeVisible();
  });

  await test.step('browse workouts and open one', async () => {
    await page.getByRole('tab', { name: 'Workouts' }).click();
    await expect(page.getByText('Morning Mobility Flow').first()).toBeVisible();
    await shoot(page, 'workouts');
    await openWorkout(page, 'Morning Mobility Flow').click();
    await expect(page.getByText('Neck Rolls')).toBeVisible();
    await shoot(page, 'workout-detail');
  });

  await test.step('AC4: completing a workout shows up in Stats', async () => {
    await page.getByRole('button', { name: 'Complete workout' }).click();
    await expect(page.getByText(/Workout logged: 20 min/)).toBeVisible();
    await page.goBack();
    await page.getByRole('tab', { name: 'Stats' }).click();
    await expect(page.getByText('Recent sessions')).toBeVisible();
    await expect(page.getByText('20 min').last()).toBeVisible();
    await shoot(page, 'stats');

    // Home reflects the new session too.
    await page.getByRole('tab', { name: 'Home' }).click();
    await expect(page.getByText('1/5')).toBeVisible();
    await shoot(page, 'home');
  });

  await test.step('nutrition plans render with totals', async () => {
    await page.getByRole('tab', { name: 'Nutrition' }).click();
    await expect(page.getByText('Balanced Day')).toBeVisible();
    await expect(page.getByText('1210 kcal').last()).toBeVisible();
    await shoot(page, 'nutrition');
  });

  await test.step('AC3: an expired access token is refreshed transparently', async () => {
    await page.evaluate((key) => {
      const tokens = JSON.parse(localStorage.getItem(key)!);
      tokens.accessToken = 'expired.token.value';
      localStorage.setItem(key, JSON.stringify(tokens));
    }, TOKENS_KEY);
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Stats' })).toBeVisible();
    const access = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).accessToken, TOKENS_KEY);
    expect(access).not.toBe('expired.token.value');
  });

  await test.step('AC5: logging out clears the tokens', async () => {
    await page.getByRole('tab', { name: 'Settings' }).click();
    await shoot(page, 'settings');
    await page.getByRole('button', { name: 'Log out' }).click();
      await expect(page.getByText('Welcome back').first()).toBeVisible();
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKENS_KEY)).toBeNull();
  });
});

test('a wrong password shows an inline error, and repeated failures are rate limited', async ({ page }) => {
  const email = uniqueEmail('limit');
  await signUp(page, email);
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByText('Welcome back').first()).toBeVisible();

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Invalid email or password')).toBeVisible();
  await shoot(page, 'login-error');

  for (let attempt = 1; attempt < 5; attempt++) {
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByText('Invalid email or password')).toBeVisible();
  }

  // Even the right password is refused once the limit is reached.
  await page.getByLabel('Password').fill('correct-horse');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Too many failed login attempts. Try again later.')).toBeVisible();
});

test('assistant chat (UI only): open, use a suggestion, send, get a demo reply', async ({ page }) => {
  await signUp(page, uniqueEmail('chat'));

  await test.step('the assistant opens from the floating button', async () => {
    await page.getByRole('button', { name: 'Open AI assistant' }).click();
    await expect(page.getByText('Hi! I\'m the Kinevo demo assistant.')).toBeVisible();
    await expect(page.getByText(/Demo assistant: no real AI is connected/)).toBeVisible();
    await shoot(page, 'chat-open');
  });

  await test.step('a suggestion fills the message box without sending', async () => {
    const suggestion = 'Design a 30-minute workout for today';
    await page.getByRole('button', { name: `Suggestion: ${suggestion}` }).click();
    await expect(page.getByLabel('Message')).toHaveValue(suggestion);
    await expect(page.getByText(suggestion)).toHaveCount(1); // only the chip so far
  });

  await test.step('sending shows the message and a demo reply', async () => {
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Assistant is typing…')).toBeVisible();
    await expect(page.getByText(/Here's a simple 30-minute plan/)).toBeVisible();
    await expect(page.getByText('Design a 30-minute workout for today')).toHaveCount(2); // chip + bubble
    await expect(page.getByLabel('Message')).toHaveValue('');
    await shoot(page, 'chat');
  });

  await test.step('the conversation survives closing and reopening', async () => {
    await page.getByRole('button', { name: 'Close assistant' }).click();
    await expect(page.getByText(HOME_MARKER)).toBeVisible();
    await page.getByRole('button', { name: 'Open AI assistant' }).click();
    await expect(page.getByText(/Here's a simple 30-minute plan/)).toBeVisible();
    await page.getByRole('button', { name: 'Close assistant' }).click();
  });

  await test.step('the button is not shown on the workout detail screen', async () => {
    await page.getByRole('tab', { name: 'Workouts' }).click();
    await openWorkout(page, 'Morning Mobility Flow').click();
    await expect(page.getByText('Neck Rolls')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open AI assistant' })).toHaveCount(0);
  });
});
