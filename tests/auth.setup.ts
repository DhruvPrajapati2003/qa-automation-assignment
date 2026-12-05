import { test as setup, expect } from '../src/fixtures/ui.fixtures';
import { USERS } from '../src/data/users';
import { ENV } from '../src/config/env';

setup('authenticate as standard_user', async ({ page, loginAs }) => {
  await loginAs(USERS.standard);

  expect((await page.context().cookies()).map((c) => c.name)).toContain('session-username');
  await page.context().storageState({ path: ENV.standardUserState });
});
