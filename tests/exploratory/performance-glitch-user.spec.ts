import { test, expect } from '../../src/fixtures/ui.fixtures';
import { USERS } from '../../src/data/users';
import { SORT_OPTIONS } from '../../src/data/products';

/**
 * BUG-02 (see docs/BUG_REPORTS.md): performance_glitch_user freezes the page for ~5s on
 * login, on every sort and when returning to the product list.
 *
 * A performance budget is used rather than a fixed wait. The budget (2s) is far from both the
 * normal value (~0.1s) and the defect (~5s), so normal network noise does not make it flaky.
 * Timing checks are environment-sensitive, so this lives in the exploratory project, not @smoke.
 */
const BUDGET_MS = 2_000;

test.describe('Known defects - performance_glitch_user', () => {
  test('BUG-02: login and sorting respond within the performance budget', { tag: ['@regression', '@known-bug'] }, async ({
    loginPage,
    inventoryPage,
  }) => {
    test.fail(true, 'BUG-02: login and sorting each block the page for ~5s');
    test.setTimeout(60_000);

    await loginPage.goto();
    await loginPage.usernameInput.fill(USERS.performanceGlitch);
    await loginPage.passwordInput.fill('secret_sauce');

    let start = Date.now();
    await loginPage.loginButton.click();
    await inventoryPage.expectLoaded();
    const loginMs = Date.now() - start;

    start = Date.now();
    await inventoryPage.sortBy(SORT_OPTIONS.priceAsc);
    const sortMs = Date.now() - start;

    test.info().annotations.push({ type: 'timing', description: `login ${loginMs} ms, sort ${sortMs} ms` });
    expect.soft(loginMs, 'login duration (ms)').toBeLessThan(BUDGET_MS);
    expect(sortMs, 'sort duration (ms)').toBeLessThan(BUDGET_MS);
  });

  test('performance_glitch_user still gets correct results despite the delay', { tag: '@regression' }, async ({
    loginAs,
    inventoryPage,
  }) => {
    // Not a defect check: proves the glitch is about speed, not correctness - and that
    // web-first assertions handle a slow UI without any fixed wait.
    await loginAs(USERS.performanceGlitch);
    const expected = [...(await inventoryPage.getPrices())].sort((a, b) => a - b).map((p) => `$${p.toFixed(2)}`);

    await inventoryPage.sortBy(SORT_OPTIONS.priceAsc);

    await expect(inventoryPage.itemPrices).toHaveText(expected);
  });
});
