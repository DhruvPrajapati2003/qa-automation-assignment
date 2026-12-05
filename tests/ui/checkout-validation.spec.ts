import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS } from '../../src/data/products';
import { DEFAULT_CUSTOMER, type CustomerInfo } from '../../src/data/checkout';

const cases: { title: string; info: Partial<CustomerInfo>; error: string; tags: string[] }[] = [
  {
    title: 'all fields empty',
    info: {},
    error: 'Error: First Name is required',
    tags: ['@smoke', '@regression'],
  },
  {
    title: 'first name missing',
    info: { lastName: DEFAULT_CUSTOMER.lastName, postalCode: DEFAULT_CUSTOMER.postalCode },
    error: 'Error: First Name is required',
    tags: ['@regression'],
  },
  {
    title: 'last name missing',
    info: { firstName: DEFAULT_CUSTOMER.firstName, postalCode: DEFAULT_CUSTOMER.postalCode },
    error: 'Error: Last Name is required',
    tags: ['@regression'],
  },
  {
    title: 'postal code missing',
    info: { firstName: DEFAULT_CUSTOMER.firstName, lastName: DEFAULT_CUSTOMER.lastName },
    error: 'Error: Postal Code is required',
    tags: ['@regression'],
  },
];

test.describe('Checkout form validation', () => {
  test.beforeEach(async ({ inventoryPage, cartPage, checkoutInfoPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(PRODUCTS.backpack.name);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.expectLoaded();
  });

  for (const { title, info, error, tags } of cases) {
    test(`shows an error when ${title}`, { tag: tags }, async ({ checkoutInfoPage }) => {
      await checkoutInfoPage.submit(info);

      await checkoutInfoPage.expectError(error);
      await checkoutInfoPage.expectLoaded(); // user stays on step one
    });
  }

  test('error can be dismissed and the form submitted once corrected', { tag: '@regression' }, async ({
    checkoutInfoPage,
    checkoutOverviewPage,
  }) => {
    await checkoutInfoPage.submit({ firstName: DEFAULT_CUSTOMER.firstName });
    await checkoutInfoPage.expectError('Error: Last Name is required');

    await checkoutInfoPage.errorCloseButton.click();
    await expect(checkoutInfoPage.errorMessage).toHaveCount(0);

    await checkoutInfoPage.submit({ lastName: DEFAULT_CUSTOMER.lastName, postalCode: DEFAULT_CUSTOMER.postalCode });
    await checkoutOverviewPage.expectLoaded();
  });

  test('entered values are kept in the fields', { tag: '@regression' }, async ({ checkoutInfoPage }) => {
    await checkoutInfoPage.enterDetails(DEFAULT_CUSTOMER);

    await expect(checkoutInfoPage.firstNameInput).toHaveValue(DEFAULT_CUSTOMER.firstName);
    await expect(checkoutInfoPage.lastNameInput).toHaveValue(DEFAULT_CUSTOMER.lastName);
    await expect(checkoutInfoPage.postalCodeInput).toHaveValue(DEFAULT_CUSTOMER.postalCode);
  });
});
