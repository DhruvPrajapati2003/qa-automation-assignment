import { test, expect } from '../../src/fixtures/api.fixtures';
import { buildBooking } from '../../src/api/bookingFactory';
import { expectJson } from '../../src/api/assertions';
import { ENV } from '../../src/config/env';

// An id that does not exist. Restful-Booker ids are small sequential numbers.
const MISSING_ID = 999_999_999;

test.describe('Booking API - authentication failures', () => {
  test('PUT without credentials is forbidden and changes nothing', { tag: ['@smoke', '@regression'] }, async ({
    bookingClient,
    createBooking,
  }) => {
    const { bookingid, booking } = await createBooking();

    const response = await bookingClient.updateBooking(bookingid, buildBooking({ firstname: 'Hacker' }), 'none');

    expect(response.status()).toBe(403);
    expect(await response.text()).toBe('Forbidden');
    expect(await expectJson(await bookingClient.getBooking(bookingid), 200)).toEqual(booking);
  });

  test('PATCH with an invalid token is forbidden and changes nothing', { tag: '@regression' }, async ({
    bookingClient,
    createBooking,
  }) => {
    const { bookingid, booking } = await createBooking();

    const response = await bookingClient.partialUpdateBooking(bookingid, { firstname: 'Hacker' }, { token: 'invalid-token' });

    expect(response.status()).toBe(403);
    expect(await expectJson(await bookingClient.getBooking(bookingid), 200)).toEqual(booking);
  });

  test('PUT with wrong Basic auth credentials is forbidden', { tag: '@regression' }, async ({ bookingClient, createBooking }) => {
    const { bookingid } = await createBooking();

    const response = await bookingClient.updateBooking(bookingid, buildBooking(), {
      basic: { username: ENV.apiUsername, password: 'wrong' },
    });

    expect(response.status()).toBe(403);
  });

  test('DELETE without credentials is forbidden and the booking still exists', { tag: '@regression' }, async ({
    bookingClient,
    createBooking,
  }) => {
    const { bookingid } = await createBooking();

    const response = await bookingClient.deleteBooking(bookingid, 'none');

    expect(response.status()).toBe(403);
    expect((await bookingClient.getBooking(bookingid)).status()).toBe(200);
  });

  test('auth with bad credentials does not return a token', { tag: '@regression' }, async ({ bookingClient }) => {
    const response = await bookingClient.createToken(ENV.apiUsername, 'wrong-password');

    // NOTE: the API answers 200 (not 401) with a reason - see docs/api-observations.md
    const body = await expectJson(response, 200);
    expect(body).toEqual({ reason: 'Bad credentials' });
    expect(body).not.toHaveProperty('token');
  });
});

test.describe('Booking API - missing ids', () => {
  test('GET a booking that does not exist returns 404', { tag: '@regression' }, async ({ bookingClient }) => {
    const response = await bookingClient.getBooking(MISSING_ID);

    expect(response.status()).toBe(404);
    expect(await response.text()).toBe('Not Found');
  });

  test('GET with a non-numeric id returns 404', { tag: '@regression' }, async ({ bookingClient }) => {
    expect((await bookingClient.getBooking('abc')).status()).toBe(404);
  });

  test('PUT / PATCH / DELETE on a missing id are rejected', { tag: '@regression' }, async ({ bookingClient, authToken }) => {
    const auth = { token: authToken };
    // The API answers 405 Method Not Allowed here rather than 404 (see docs/api-observations.md).
    // We assert the documented current behaviour, and also that it is a client error.
    for (const response of [
      await bookingClient.updateBooking(MISSING_ID, buildBooking(), auth),
      await bookingClient.partialUpdateBooking(MISSING_ID, { firstname: 'x' }, auth),
      await bookingClient.deleteBooking(MISSING_ID, auth),
    ]) {
      expect(response.status()).toBe(405);
    }
  });
});

test.describe('Booking API - invalid payloads', () => {
  test('malformed JSON is rejected with 400', { tag: '@regression' }, async ({ bookingClient }) => {
    const response = await bookingClient.createBookingRaw('{"firstname": "broken"');

    expect(response.status()).toBe(400);
  });

  test('create with required fields missing is rejected', { tag: '@regression' }, async ({ bookingClient, trackForCleanup }) => {
    const response = await bookingClient.createBooking({ firstname: 'OnlyFirstName' });
    // safety net (registered before asserting): if the API ever accepts it, the record is still cleaned up
    if (response.ok()) trackForCleanup(((await response.json()) as { bookingid: number }).bookingid);

    // Must not succeed. Currently 500 (a 400 would be more correct - see docs/api-observations.md)
    expect(response.ok()).toBe(false);
    expect(response.status()).toBe(500);
  });

  test('PUT with an incomplete body is rejected with 400 and changes nothing', { tag: '@regression' }, async ({
    bookingClient,
    createBooking,
    authToken,
  }) => {
    const { bookingid, booking } = await createBooking();

    const response = await bookingClient.updateBooking(bookingid, { firstname: 'OnlyFirstName' }, { token: authToken });

    expect(response.status()).toBe(400);
    expect(await expectJson(await bookingClient.getBooking(bookingid), 200)).toEqual(booking);
  });
});
