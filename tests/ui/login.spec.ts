import { test, expect } from '../../src/fixtures/ui.fixtures';
import { USERS } from '../../src/data/users';

// Login tests must start logged out, so they opt out of the shared storageState.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard user can log in and log out', { tag: ['@smoke', '@regression'] }, async ({ page, loginPage, inventoryPage }) => {
    await loginPage.login(USERS.standard);
    await inventoryPage.expectLoaded();
    await expect(inventoryPage.items).toHaveCount(6);

    await inventoryPage.header.logout();
    await expect(loginPage.loginButton).toBeVisible();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  const invalidLogins = [
    {
      title: 'locked out user is rejected',
      tags: ['@smoke', '@regression'],
      username: USERS.lockedOut,
      password: undefined,
      error: 'Epic sadface: Sorry, this user has been locked out.',
    },
    {
      title: 'wrong password is rejected',
      tags: ['@regression'],
      username: USERS.standard,
      password: 'wrong_password',
      error: 'Epic sadface: Username and password do not match any user in this service',
    },
    {
      title: 'unknown user is rejected',
      tags: ['@regression'],
      username: 'unknown_user',
      password: undefined,
      error: 'Epic sadface: Username and password do not match any user in this service',
    },
    {
      title: 'empty username is rejected',
      tags: ['@regression'],
      username: '',
      password: undefined,
      error: 'Epic sadface: Username is required',
    },
    {
      title: 'empty password is rejected',
      tags: ['@regression'],
      username: USERS.standard,
      password: '',
      error: 'Epic sadface: Password is required',
    },
  ];

  for (const { title, tags, username, password, error } of invalidLogins) {
    test(title, { tag: tags }, async ({ page, loginPage }) => {
      await loginPage.login(username, password);

      await loginPage.expectError(error);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }

  test('protected page cannot be opened without logging in', { tag: '@regression' }, async ({ page, loginPage }) => {
    await page.goto('/inventory.html');

    await loginPage.expectError("Epic sadface: You can only access '/inventory.html' when you are logged in.");
    await expect(loginPage.loginButton).toBeVisible();
  });
});
