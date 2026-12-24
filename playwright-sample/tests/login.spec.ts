import { test, expect } from '../fixtures/test';
import { buyer } from '../data/users';

// These tests need a signed-out browser, so drop the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test('a wrong password shows an error', async ({ page, loginPage }) => {
  await loginPage.open();
  await loginPage.login(buyer.email, 'wrong');
  await expect(loginPage.error).toHaveText('Wrong email or password');
  await expect(page).toHaveURL(/login/);
});

test('the shop sends a signed-out visitor to the login page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/login/);
});
