import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS } from '../../src/data/products';

const { backpack, bikeLight, onesie } = PRODUCTS;

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.expectLoaded();
    await inventoryPage.header.expectCartCount(0); // every test starts with an empty cart
  });

  test('adding products updates the badge and the cart contents', { tag: ['@smoke', '@regression'] }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(backpack.name);
    await inventoryPage.header.expectCartCount(1);

    await inventoryPage.addToCart(bikeLight.name);
    await inventoryPage.header.expectCartCount(2);

    await inventoryPage.header.openCart();
    await cartPage.expectLoaded();
    await cartPage.expectContents([backpack, bikeLight]);
  });

  test('removing a product from the inventory page', { tag: '@regression' }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(backpack.name, bikeLight.name);
    await inventoryPage.header.expectCartCount(2);

    await inventoryPage.removeFromCart(backpack.name);

    await inventoryPage.header.expectCartCount(1);
    await inventoryPage.header.openCart();
    await cartPage.expectContents([bikeLight]);
  });

  test('removing products from the cart page', { tag: '@regression' }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(backpack.name, onesie.name);
    await inventoryPage.header.openCart();
    await cartPage.expectContents([backpack, onesie]);

    await cartPage.remove(backpack.name);
    await cartPage.header.expectCartCount(1);
    await cartPage.expectContents([onesie]);

    await cartPage.remove(onesie.name);
    await cartPage.header.expectCartCount(0);
    await expect(cartPage.items).toHaveCount(0);
  });

  test('removed item can be added again from the inventory page', { tag: '@regression' }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(backpack.name);
    await inventoryPage.header.openCart();
    await cartPage.remove(backpack.name);

    await cartPage.continueShoppingButton.click();
    await inventoryPage.expectLoaded();
    await expect(inventoryPage.addToCartButton(backpack.name)).toBeVisible();
    await inventoryPage.header.expectCartCount(0);
  });

  test('all products can be added at once', { tag: '@regression' }, async ({ inventoryPage, cartPage }) => {
    const all = Object.values(PRODUCTS);
    await inventoryPage.addToCart(...all.map((p) => p.name));

    await inventoryPage.header.expectCartCount(all.length);
    await inventoryPage.header.openCart();
    await cartPage.expectContents(all);
  });
});
