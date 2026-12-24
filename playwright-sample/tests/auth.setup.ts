import { test as setup, expect } from '../fixtures/test';
import { buyer } from '../data/users';

setup('sign in once', async ({ page, loginPage }) => {
  await loginPage.open();
  await loginPage.login(buyer.email, buyer.password);
  await expect(page.getByRole('heading', { name: 'Tea shop' })).toBeVisible();
  await page.context().storageState({ path: '.auth/buyer.json' });
});
