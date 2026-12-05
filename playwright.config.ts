import { defineConfig, devices } from '@playwright/test';
import { ENV } from './src/config/env';

/**
 * Projects
 *  - setup        : logs in once as standard_user and saves storageState (.auth/)
 *  - ui           : SauceDemo UI tests, reuse the saved storageState
 *  - exploratory  : confirmed defects found while exploring problem_user / performance_glitch_user
 *  - legacy       : the corrected "flaky" tests from the assignment appendix
 *  - api          : Restful-Booker API tests (no browser)
 *
 * Run a subset by tag:  npx playwright test --grep @smoke
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    testIdAttribute: 'data-test', // SauceDemo exposes stable data-test attributes
  },

  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
      use: { baseURL: ENV.uiBaseUrl },
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        baseURL: ENV.uiBaseUrl,
        storageState: ENV.standardUserState,
      },
    },
    {
      name: 'exploratory',
      testDir: './tests/exploratory',
      use: { ...devices['Desktop Chrome'], baseURL: ENV.uiBaseUrl },
    },
    {
      name: 'legacy',
      testDir: './tests/legacy',
      use: { ...devices['Desktop Chrome'], baseURL: ENV.uiBaseUrl },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: ENV.apiBaseUrl,
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
  ],
});
