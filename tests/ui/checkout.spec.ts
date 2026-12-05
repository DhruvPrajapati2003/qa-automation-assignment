import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS, type Product } from '../../src/data/products';
import { DEFAULT_CUSTOMER, TAX_RATE } from '../../src/data/checkout';
import { calculateOrder, formatPrice } from '../../src/utils/money';

const orders: { title: string; products: Product[]; tags: string[] }[] = [
  { title: 'single item', products: [PRODUCTS.backpack], tags: ['@smoke', '@regression'] },
  {
    title: 'multiple items',
    products: [PRODUCTS.bikeLight, PRODUCTS.boltTShirt, PRODUCTS.fleeceJacket],
    tags: ['@regression'],
  },
];

test.describe('Checkout', () => {
  for (const { title, products, tags } of orders) {
    test(`complete checkout with ${title} and verify totals`, { tag: tags }, async ({
      inventoryPage,
      cartPage,
      checkoutInfoPage,
      checkoutOverviewPage,
      checkoutCompletePage,
    }) => {
      await inventoryPage.goto();
      await inventoryPage.addToCart(...products.map((p) => p.name));
      await inventoryPage.header.openCart();
      await cartPage.expectContents(products);
      await cartPage.checkout();

      await checkoutInfoPage.expectLoaded();
      await checkoutInfoPage.submit(DEFAULT_CUSTOMER);

      await checkoutOverviewPage.expectLoaded();
      await expect(checkoutOverviewPage.itemNames).toHaveText(products.map((p) => p.name));
      await expect(checkoutOverviewPage.itemPrices).toHaveText(products.map((p) => formatPrice(p.price)));
      // expected totals are calculated independently from the product data
      await checkoutOverviewPage.expectSummary(calculateOrder(products.map((p) => p.price), TAX_RATE));

      await checkoutOverviewPage.finish();

      await checkoutCompletePage.expectLoaded();
      await checkoutCompletePage.header.expectCartCount(0); // cart is emptied after the order
    });
  }

  test('cancel on the information step returns to the cart with items intact', { tag: '@regression' }, async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
  }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(PRODUCTS.onesie.name);
    await inventoryPage.header.openCart();
    await cartPage.checkout();

    await checkoutInfoPage.cancelButton.click();

    await cartPage.expectLoaded();
    await cartPage.expectContents([PRODUCTS.onesie]);
  });
});
