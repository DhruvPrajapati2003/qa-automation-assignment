import { randomUUID } from 'crypto';
import type { Booking } from './types';

/** YYYY-MM-DD, `daysFromNow` days after today (UTC). */
function isoDate(daysFromNow: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

/**
 * Builds a valid booking with a unique last name, so data created by one test
 * (or by another person using the public demo) can never be confused with another.
 */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  const unique = randomUUID().slice(0, 8);
  return {
    firstname: 'QA',
    lastname: `Auto-${unique}`,
    totalprice: 150 + Math.floor(Math.random() * 500),
    depositpaid: true,
    bookingdates: { checkin: isoDate(30), checkout: isoDate(33) },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
