import { test, expect } from '../../src/fixtures/ui.fixtures';
import { SORT_OPTIONS, type SortOption } from '../../src/data/products';
import { formatPrice } from '../../src/utils/money';

/**
 * The expected order is computed from the products currently on the page
 * (not hard-coded), then compared with the order the UI actually shows.
 * toHaveText() with an array checks every element *in order* and retries,
 * so a broken or slow sort fails instead of passing by accident.
 */
test.describe('Product sorting', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.expectLoaded();
  });

  test('default sort is Name (A to Z)', { tag: '@regression' }, async ({ inventoryPage }) => {
    await expect(inventoryPage.activeSortOption).toHaveText(SORT_OPTIONS.nameAsc.label);
    const names = await inventoryPage.getNames();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  const nameCases: { option: SortOption; compare: (a: string, b: string) => number }[] = [
    { option: SORT_OPTIONS.nameDesc, compare: (a, b) => b.localeCompare(a) },
    { option: SORT_OPTIONS.nameAsc, compare: (a, b) => a.localeCompare(b) },
  ];

  for (const { option, compare } of nameCases) {
    test(`sorts by ${option.label}`, { tag: '@regression' }, async ({ inventoryPage }) => {
      const expected = [...(await inventoryPage.getNames())].sort(compare);
      // Sort away from the default first, so "A to Z" is a real change and not a no-op.
      if (option === SORT_OPTIONS.nameAsc) await inventoryPage.sortBy(SORT_OPTIONS.nameDesc);

      await inventoryPage.sortBy(option);

      await expect(inventoryPage.itemNames).toHaveText(expected);
    });
  }

  const priceCases: { option: SortOption; compare: (a: number, b: number) => number; tags: string[] }[] = [
    { option: SORT_OPTIONS.priceAsc, compare: (a, b) => a - b, tags: ['@smoke', '@regression'] },
    { option: SORT_OPTIONS.priceDesc, compare: (a, b) => b - a, tags: ['@regression'] },
  ];

  for (const { option, compare, tags } of priceCases) {
    test(`sorts by ${option.label}`, { tag: tags }, async ({ inventoryPage }) => {
      const expected = [...(await inventoryPage.getPrices())].sort(compare).map(formatPrice);
      // Guard: the default order must NOT already be the expected order, otherwise the test proves nothing.
      await expect(inventoryPage.itemPrices).not.toHaveText(expected);

      await inventoryPage.sortBy(option);

      await expect(inventoryPage.itemPrices).toHaveText(expected);
    });
  }
});
