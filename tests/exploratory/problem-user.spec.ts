import { test, expect } from '../../src/fixtures/ui.fixtures';
import { USERS } from '../../src/data/users';
import { PRODUCTS } from '../../src/data/products';
import { DEFAULT_CUSTOMER } from '../../src/data/checkout';

/**
 * Confirmed defects (see docs/BUG_REPORTS.md).
 *
 * test.fail() means: "this test is EXPECTED to fail because of a known bug".
 *  - While the bug exists, the assertion fails  -> Playwright reports the test as passed (expected failure).
 *  - Once the bug is fixed, the assertion passes -> Playwright reports a failure, telling us to remove test.fail().
 * So the suite stays green, but nobody can forget about the bug.
 */
test.describe('Known defects - problem_user', () => {
  test('BUG-01: problem_user can complete the checkout information step', { tag: ['@regression', '@known-bug'] }, async ({
    loginAs,
    inventoryPage,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
  }) => {
    test.fail(true, 'BUG-01: typing in "Last Name" overwrites "First Name"; checkout is blocked');

    await loginAs(USERS.problem);
    await inventoryPage.addToCart(PRODUCTS.backpack.name);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.expectLoaded();

    await checkoutInfoPage.enterDetails(DEFAULT_CUSTOMER);

    // each field must keep its own value
    await expect(checkoutInfoPage.firstNameInput).toHaveValue(DEFAULT_CUSTOMER.firstName, { timeout: 3_000 });
    await expect(checkoutInfoPage.lastNameInput).toHaveValue(DEFAULT_CUSTOMER.lastName, { timeout: 3_000 });

    await checkoutInfoPage.continue();
    await checkoutOverviewPage.expectLoaded();
  });

  test('problem_user can add every product to the cart', { tag: ['@regression', '@known-bug'] }, async ({ loginAs, inventoryPage }) => {
    test.fail(true, 'Additional observation: "Add to cart" does nothing for 3 of the 6 products');

    await loginAs(USERS.problem);
    for (const product of Object.values(PRODUCTS)) {
      await inventoryPage.addToCartButton(product.name).click();
    }

    await inventoryPage.header.expectCartCount(Object.keys(PRODUCTS).length);
  });
});
