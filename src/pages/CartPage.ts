import { expect, type Locator, type Page } from '@playwright/test';
import { Header } from './components/Header';
import type { Product } from '../data/products';
import { formatPrice } from '../utils/money';

export class CartPage {
  readonly header: Header;
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
  }

  async goto(): Promise<void> {
    await this.page.goto('/cart.html');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/cart\.html$/);
    await expect(this.title).toHaveText('Your Cart');
  }

  item(productName: string): Locator {
    return this.items.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(productName, { exact: true }),
    });
  }

  async remove(productName: string): Promise<void> {
    await this.item(productName).getByRole('button', { name: 'Remove' }).click();
    await expect(this.item(productName)).toHaveCount(0);
  }

  /** Verifies the cart contains exactly these products (names, prices and quantity 1), in order. */
  async expectContents(products: readonly Product[]): Promise<void> {
    await expect(this.items).toHaveCount(products.length);
    await expect(this.itemNames).toHaveText(products.map((p) => p.name));
    await expect(this.itemPrices).toHaveText(products.map((p) => formatPrice(p.price)));
    await expect(this.page.getByTestId('item-quantity')).toHaveText(products.map(() => '1'));
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
