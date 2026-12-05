import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS } from '../../src/data/products';

const { backpack, fleeceJacket } = PRODUCTS;

/** SauceDemo keeps the cart in localStorage, so it should survive a page reload. */
test.describe('Cart after page reload', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(backpack.name, fleeceJacket.name);
    await inventoryPage.header.expectCartCount(2);
  });

  test('inventory page keeps badge and button state after reload', { tag: ['@smoke', '@regression'] }, async ({ page, inventoryPage }) => {
    await page.reload();

    await inventoryPage.expectLoaded();
    await inventoryPage.header.expectCartCount(2);
    await expect(inventoryPage.removeButton(backpack.name)).toBeVisible();
    await expect(inventoryPage.removeButton(fleeceJacket.name)).toBeVisible();
    await expect(inventoryPage.addToCartButton(PRODUCTS.onesie.name)).toBeVisible();
  });

  test('cart page keeps its contents after reload', { tag: '@regression' }, async ({ page, inventoryPage, cartPage }) => {
    await inventoryPage.header.openCart();
    await cartPage.expectContents([backpack, fleeceJacket]);

    await page.reload();

    await cartPage.expectLoaded();
    await cartPage.expectContents([backpack, fleeceJacket]);
    await cartPage.header.expectCartCount(2);
  });

  test('removal made before reload is also persisted', { tag: '@regression' }, async ({ page, inventoryPage, cartPage }) => {
    await inventoryPage.removeFromCart(backpack.name);
    await page.reload();

    await inventoryPage.header.expectCartCount(1);
    await inventoryPage.header.openCart();
    await cartPage.expectContents([fleeceJacket]);
  });
});
