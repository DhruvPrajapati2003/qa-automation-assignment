import { test, expect, type Page } from '@playwright/test';

/**
 * Corrected versions of the four legacy tests (original: tests/legacy/original/legacy.original.ts).
 * They intentionally stay self-contained (no page objects) so the fixes are easy to compare
 * with the original. What was wrong and what changed is written above every test and in the README.
 *
 * Global fixes:
 *  - removed the shared `cartCount` variable: each test owns its expected values
 *  - relative URLs (baseURL from playwright.config.ts) instead of hard-coded ones
 *  - data-test / role locators instead of CSS classes and positional XPath
 */

const PASSWORD = 'secret_sauce';

async function login(page: Page, username: string): Promise<void> {
  await page.goto('/');
  await page.getByTestId('username').fill(username);
  await page.getByTestId('password').fill(PASSWORD);
  await page.getByTestId('login-button').click();
  // web-first: waits as long as needed (performance_glitch_user takes ~5s), no fixed sleep
  await expect(page).toHaveURL(/\/inventory\.html$/);
}

test.describe('legacy suite (corrected)', () => {
  // WAS: the two page.fill() calls were not awaited, so the click could happen before the
  // fields were filled; then a fixed 3s sleep and a one-shot isVisible() check that never retries.
  test('login works', { tag: '@smoke' }, async ({ page }) => {
    await login(page, 'standard_user');

    await expect(page.getByTestId('title')).toHaveText('Products');
    await expect(page.getByTestId('inventory-item')).toHaveCount(6);
  });

  // WAS: expected value came from the shared `cartCount` that other tests also changed (order /
  // worker dependent), the positional XPath (div[1]/div[3]/button) does not match the current DOM,
  // and textContent() reads the badge once without waiting.
  test('add item to cart', { tag: '@regression' }, async ({ page }) => {
    await login(page, 'standard_user');
    const backpack = page.getByTestId('inventory-item').filter({ hasText: 'Sauce Labs Backpack' });

    await backpack.getByRole('button', { name: 'Add to cart' }).click();

    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
    await expect(backpack.getByRole('button', { name: 'Remove' })).toBeVisible();
  });

  // WAS: `toBeGreaterThanOrEqual(0)` can never fail, and the test counted `.cart_item` on the
  // inventory page, where there are none. Now it opens the cart and checks exact count + names.
  test('cart has two items', { tag: '@regression' }, async ({ page }) => {
    await login(page, 'performance_glitch_user');
    const items = page.getByTestId('inventory-item');
    const first = items.filter({ hasText: 'Sauce Labs Backpack' });
    const second = items.filter({ hasText: 'Sauce Labs Bike Light' });

    await first.getByRole('button', { name: 'Add to cart' }).click();
    await second.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('2');

    await page.getByTestId('shopping-cart-link').click();

    await expect(page.getByTestId('inventory-item')).toHaveCount(2);
    await expect(page.getByTestId('inventory-item-name')).toHaveText(['Sauce Labs Backpack', 'Sauce Labs Bike Light']);
  });

  // WAS: only checked that some prices exist (`length > 0`), so it passed even if sorting did nothing.
  // Now the expected order is computed from the prices on the page and compared element by element.
  test('sort by price low to high', { tag: '@regression' }, async ({ page }) => {
    await login(page, 'standard_user');
    const prices = page.getByTestId('inventory-item-price');
    const toNumber = (t: string) => Number(t.replace('$', ''));

    const before = (await prices.allTextContents()).map(toNumber);
    const expected = [...before].sort((a, b) => a - b).map((p) => `$${p.toFixed(2)}`);
    await expect(prices).not.toHaveText(expected); // guard: default order must differ, or the test proves nothing

    await page.getByTestId('product-sort-container').selectOption('lohi');

    await expect(page.getByTestId('active-option')).toHaveText('Price (low to high)');
    await expect(prices).toHaveText(expected);
  });
});
