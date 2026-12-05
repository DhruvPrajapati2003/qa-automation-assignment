import { test as setup, expect } from '../src/fixtures/ui.fixtures';
import { USERS } from '../src/data/users';
import { ENV } from '../src/config/env';

/**
 * Logs in once and stores the session (the "session-username" cookie and
 * localStorage) so UI tests can start directly on an authenticated page.
 * Every test still gets its own fresh browser context created from this file,
 * so the cart (kept in localStorage) is empty at the start of every test.
 */
setup('authenticate as standard_user', async ({ page, loginAs }) => {
  await loginAs(USERS.standard);
  // make sure the session cookie really exists before saving it
  expect((await page.context().cookies()).map((c) => c.name)).toContain('session-username');
  await page.context().storageState({ path: ENV.standardUserState });
});
