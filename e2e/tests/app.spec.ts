import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const SHOTS = path.resolve(__dirname, '../../docs/screenshots');
const shoot = async (page: Page, name: string) => {
  if (process.env.SCREENSHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};

const uniqueEmail = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
const TOKENS_KEY = 'kinevo.tokens';

async function signUp(page: Page, email: string) {
  await page.goto('/');
  await page.getByText("Don't have an account? Sign up").click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('correct-horse');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Browse workouts')).toBeVisible();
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
  });

  await test.step('AC1: registering lands on Home', async () => {
    await page.getByText("Don't have an account? Sign up").click();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('correct-horse');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Browse workouts')).toBeVisible();
    await expect(page.getByText(email.split('@')[0]!)).toBeVisible();
  });

  await test.step('AC2: the session survives a reload', async () => {
    await page.reload();
    await expect(page.getByText('Browse workouts')).toBeVisible();
  });

  await test.step('browse workouts and open one', async () => {
    await page.getByRole('tab', { name: 'Workouts' }).click();
    await expect(page.getByText('Morning Mobility Flow').first()).toBeVisible();
    await shoot(page, 'workouts');
    await page.getByText('Morning Mobility Flow').first().click();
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
    await expect(page.getByText('1 workout ·')).toBeVisible();
    await shoot(page, 'home');
  });

  await test.step('nutrition plans render with totals', async () => {
    await page.getByRole('tab', { name: 'Nutrition' }).click();
    await expect(page.getByText('Balanced Day')).toBeVisible();
    await expect(page.getByText('1210 kcal')).toBeVisible();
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
