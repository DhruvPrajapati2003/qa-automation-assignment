import { expect, type Locator, type Page } from '@playwright/test';
import type { OrderSummary } from '../utils/money';
import { formatPrice } from '../utils/money';

/** Checkout step two: "Overview" with item total, tax and total. */
export class CheckoutOverviewPage {
  readonly title: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/checkout-step-two\.html$/);
    await expect(this.title).toHaveText('Checkout: Overview');
  }

  async expectSummary(summary: OrderSummary): Promise<void> {
    await expect(this.subtotalLabel).toHaveText(`Item total: ${formatPrice(summary.itemTotal)}`);
    await expect(this.taxLabel).toHaveText(`Tax: ${formatPrice(summary.tax)}`);
    await expect(this.totalLabel).toHaveText(`Total: ${formatPrice(summary.total)}`);
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
