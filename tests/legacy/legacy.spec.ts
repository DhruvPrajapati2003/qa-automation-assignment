import { test, expect, type Page } from '@playwright/test';

const PASSWORD = 'secret_sauce';

async function login(page: Page, username: string): Promise<void> {
  await page.goto('/');
  await page.getByTestId('username').fill(username);
  await page.getByTestId('password').fill(PASSWORD);
  await page.getByTestId('login-button').click();

  await expect(page).toHaveURL(/\/inventory\.html$/);
}

test.describe('legacy suite (corrected)', () => {
  test('login works', { tag: '@smoke' }, async ({ page }) => {
    await login(page, 'standard_user');

    await expect(page.getByTestId('title')).toHaveText('Products');
    await expect(page.getByTestId('inventory-item')).toHaveCount(6);
  });

  test('add item to cart', { tag: '@regression' }, async ({ page }) => {
    await login(page, 'standard_user');
    const backpack = page.getByTestId('inventory-item').filter({ hasText: 'Sauce Labs Backpack' });

    await backpack.getByRole('button', { name: 'Add to cart' }).click();

    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
    await expect(backpack.getByRole('button', { name: 'Remove' })).toBeVisible();
  });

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

  test('sort by price low to high', { tag: '@regression' }, async ({ page }) => {
    await login(page, 'standard_user');
    const prices = page.getByTestId('inventory-item-price');
    const toNumber = (t: string) => Number(t.replace('$', ''));

    const before = (await prices.allTextContents()).map(toNumber);
    const expected = [...before].sort((a, b) => a - b).map((p) => `$${p.toFixed(2)}`);
    await expect(prices).not.toHaveText(expected);

    await page.getByTestId('product-sort-container').selectOption('lohi');

    await expect(page.getByTestId('active-option')).toHaveText('Price (low to high)');
    await expect(prices).toHaveText(expected);
  });
});
