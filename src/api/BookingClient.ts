import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './types';

export type AuthMode = { token: string } | { basic: { username: string; password: string } } | 'none';

/**
 * Thin client for the Restful-Booker API.
 * Methods return the raw APIResponse so every test decides what status / body to assert -
 * this keeps the client reusable for both positive and negative tests.
 */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  createToken(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth', { data: { username, password } });
  }

  getBookingIds(filter?: Record<string, string>): Promise<APIResponse> {
    return this.request.get('/booking', { params: filter });
  }

  getBooking(id: number | string): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  /** `data` is `unknown` on purpose so negative tests can send invalid payloads. */
  createBooking(data: unknown): Promise<APIResponse> {
    return this.request.post('/booking', { data });
  }

  /** Sends a raw string body (e.g. malformed JSON). */
  createBookingRaw(body: string): Promise<APIResponse> {
    return this.request.post('/booking', { data: body, headers: { 'Content-Type': 'application/json' } });
  }

  updateBooking(id: number | string, data: Booking | unknown, auth: AuthMode): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data, headers: authHeaders(auth) });
  }

  partialUpdateBooking(id: number | string, data: Partial<Booking>, auth: AuthMode): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data, headers: authHeaders(auth) });
  }

  deleteBooking(id: number | string, auth: AuthMode): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: authHeaders(auth) });
  }
}

/** Restful-Booker accepts either a "token" cookie or HTTP Basic auth for write operations. */
function authHeaders(auth: AuthMode): Record<string, string> {
  if (auth === 'none') return {};
  if ('token' in auth) return { Cookie: `token=${auth.token}` };
  const encoded = Buffer.from(`${auth.basic.username}:${auth.basic.password}`).toString('base64');
  return { Authorization: `Basic ${encoded}` };
}
