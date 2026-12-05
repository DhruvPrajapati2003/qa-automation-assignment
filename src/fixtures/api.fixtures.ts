import { test as base, expect } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import { buildBooking } from '../api/bookingFactory';
import { expectCreateBookingShape, expectJson } from '../api/assertions';
import type { Booking, CreateBookingResponse } from '../api/types';
import { ENV } from '../config/env';

interface ApiFixtures {
  bookingClient: BookingClient;
  /** Creates a booking through the API and deletes it automatically after the test. */
  createBooking: (overrides?: Partial<Booking>) => Promise<CreateBookingResponse>;
  /** Register an id created inside a test so it is deleted after the test. */
  trackForCleanup: (id: number) => void;
}

interface ApiWorkerFixtures {
  authToken: string;
}

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  // one token per worker is enough - avoids calling /auth before every test
  authToken: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext({ baseURL: ENV.apiBaseUrl });
      const response = await new BookingClient(request).createToken(ENV.apiUsername, ENV.apiPassword);
      const body = (await expectJson(response, 200)) as { token?: string };
      expect(body.token, 'auth should return a token').toEqual(expect.any(String));
      await request.dispose();
      await use(body.token as string);
    },
    { scope: 'worker' },
  ],

  bookingClient: async ({ request }, use) => {
    await use(new BookingClient(request));
  },

  trackForCleanup: async ({ bookingClient, authToken }, use) => {
    const ids = new Set<number>();
    await use((id) => ids.add(id));

    // Teardown runs even if the test failed. 201 = deleted, 405 = already gone
    // (e.g. the test deleted it itself), anything else is worth reporting.
    for (const id of ids) {
      const response = await bookingClient.deleteBooking(id, { token: authToken });
      expect([201, 405], `cleanup of booking ${id} returned ${response.status()}`).toContain(response.status());
    }
  },

  createBooking: async ({ bookingClient, trackForCleanup }, use) => {
    await use(async (overrides) => {
      const response = await bookingClient.createBooking(buildBooking(overrides));
      const body = await expectJson(response, 200);
      expectCreateBookingShape(body);
      trackForCleanup(body.bookingid);
      return body;
    });
  },
});

export { expect };
