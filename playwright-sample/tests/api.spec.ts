import { test, expect } from '../fixtures/test';

test('the products API returns names and prices', async ({ request }) => {
  const response = await request.get('/api/products');
  expect(response.status()).toBe(200);

  const products = await response.json();
  expect(products).toHaveLength(3);
  expect(products[0]).toEqual({ name: 'Green tea', price: 120 });
});

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('the products API refuses a visitor', async ({ request }) => {
    const response = await request.get('/api/products');
    expect(response.status()).toBe(401);
  });
});
