import { test, expect } from '../fixtures/test';

test('adding a product changes the cart count', async ({ shopPage }) => {
  await shopPage.addToCart('Green tea');
  await expect(shopPage.cartCount).toHaveText('1');
});

test('the shop lists every product', async ({ shopPage }) => {
  await expect(shopPage.products).toHaveCount(3);
});

test('a server error is explained to the user', async ({ page, shopPage }) => {
  await page.route('**/api/products', route => route.fulfill({ status: 500 }));
  await page.reload();
  await expect(shopPage.error).toHaveText('Could not load products');
});
