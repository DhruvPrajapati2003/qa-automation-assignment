import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './types';

export type AuthMode = { token: string } | { basic: { username: string; password: string } } | 'none';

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

  createBooking(data: unknown): Promise<APIResponse> {
    return this.request.post('/booking', { data });
  }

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

function authHeaders(auth: AuthMode): Record<string, string> {
  if (auth === 'none') return {};
  if ('token' in auth) return { Cookie: `token=${auth.token}` };
  const encoded = Buffer.from(`${auth.basic.username}:${auth.basic.password}`).toString('base64');
  return { Authorization: `Basic ${encoded}` };
}
