import { expect, type APIResponse } from '@playwright/test';
import type { Booking, CreateBookingResponse } from './types';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function expectBookingShape(body: unknown): asserts body is Booking {
  expect(body).toEqual(
    expect.objectContaining({
      firstname: expect.any(String),
      lastname: expect.any(String),
      totalprice: expect.any(Number),
      depositpaid: expect.any(Boolean),
      bookingdates: {
        checkin: expect.stringMatching(ISO_DATE),
        checkout: expect.stringMatching(ISO_DATE),
      },
    }),
  );
}

export function expectCreateBookingShape(body: unknown): asserts body is CreateBookingResponse {
  expect(body).toEqual({ bookingid: expect.any(Number), booking: expect.anything() });
  expectBookingShape((body as CreateBookingResponse).booking);
}

export async function expectJson(response: APIResponse, status: number): Promise<unknown> {
  const text = await response.text();
  expect(response.status(), `Unexpected status. Body: ${text}`).toBe(status);
  expect(response.headers()['content-type']).toContain('application/json');
  return JSON.parse(text);
}
