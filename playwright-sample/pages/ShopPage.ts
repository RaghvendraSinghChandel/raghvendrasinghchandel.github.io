import type { Locator, Page } from '@playwright/test';

export class ShopPage {
  readonly heading: Locator;
  readonly products: Locator;
  readonly cartCount: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Tea shop' });
    this.products = page.getByRole('listitem');
    this.cartCount = page.getByTestId('cart-count');
    this.error = page.getByRole('alert');
  }

  async open() {
    await this.page.goto('/');
  }

  async addToCart(name: string) {
    await this.products
      .filter({ hasText: name })
      .getByRole('button', { name: 'Add to cart' })
      .click();
  }
}
