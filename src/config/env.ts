import path from 'path';

/**
 * Central place for environment values. Everything can be overridden with
 * environment variables so the same suite can point at another environment.
 * The defaults are the public demo values given in the assignment.
 */
export const ENV = {
  uiBaseUrl: process.env.UI_BASE_URL ?? 'https://www.saucedemo.com',
  apiBaseUrl: process.env.API_BASE_URL ?? 'https://restful-booker.herokuapp.com',

  uiPassword: process.env.SAUCE_PASSWORD ?? 'secret_sauce',

  apiUsername: process.env.BOOKER_USERNAME ?? 'admin',
  apiPassword: process.env.BOOKER_PASSWORD ?? 'password123',

  standardUserState: path.join(__dirname, '..', '..', '.auth', 'standard_user.json'),
} as const;
