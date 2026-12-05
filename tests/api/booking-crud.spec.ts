import { test, expect } from '../../src/fixtures/api.fixtures';
import { buildBooking } from '../../src/api/bookingFactory';
import { expectBookingShape, expectCreateBookingShape, expectJson } from '../../src/api/assertions';
import type { BookingIdEntry } from '../../src/api/types';
import { ENV } from '../../src/config/env';

test.describe('Booking API - happy path', () => {
  test('create a booking', { tag: ['@smoke', '@regression'] }, async ({ bookingClient, trackForCleanup }) => {
    const payload = buildBooking();

    const response = await bookingClient.createBooking(payload);

    const body = await expectJson(response, 200);
    expectCreateBookingShape(body);
    trackForCleanup(body.bookingid);
    expect(body.bookingid).toBeGreaterThan(0);
    expect(body.booking).toEqual(payload); // server echoes exactly what we sent
  });

  test('retrieve a booking by id', { tag: ['@smoke', '@regression'] }, async ({ bookingClient, createBooking }) => {
    const { bookingid, booking } = await createBooking();

    const body = await expectJson(await bookingClient.getBooking(bookingid), 200);

    expectBookingShape(body);
    expect(body).toEqual(booking);
  });

  test('new booking can be found with the name filter', { tag: '@regression' }, async ({ bookingClient, createBooking }) => {
    const { bookingid, booking } = await createBooking();

    const body = (await expectJson(
      await bookingClient.getBookingIds({ firstname: booking.firstname, lastname: booking.lastname }),
      200,
    )) as BookingIdEntry[];

    expect(body).toContainEqual({ bookingid });
  });

  test('update a booking with PUT (full replacement)', { tag: ['@smoke', '@regression'] }, async ({
    bookingClient,
    createBooking,
    authToken,
  }) => {
    const { bookingid } = await createBooking();
    const updated = buildBooking({
      firstname: 'Updated',
      totalprice: 999,
      depositpaid: false,
      additionalneeds: 'Late checkout',
    });

    const putBody = await expectJson(await bookingClient.updateBooking(bookingid, updated, { token: authToken }), 200);
    expect(putBody).toEqual(updated);

    // verify it was really persisted, not just echoed back
    const getBody = await expectJson(await bookingClient.getBooking(bookingid), 200);
    expect(getBody).toEqual(updated);
  });

  test('partially update a booking with PATCH', { tag: '@regression' }, async ({ bookingClient, createBooking, authToken }) => {
    const { bookingid, booking } = await createBooking();
    const patch = { firstname: 'Patched', totalprice: 321 };

    const patchBody = await expectJson(
      await bookingClient.partialUpdateBooking(bookingid, patch, { token: authToken }),
      200,
    );

    const expected = { ...booking, ...patch }; // untouched fields must stay the same
    expect(patchBody).toEqual(expected);
    expect(await expectJson(await bookingClient.getBooking(bookingid), 200)).toEqual(expected);
  });

  test('PATCH also works with HTTP Basic auth', { tag: '@regression' }, async ({ bookingClient, createBooking }) => {
    const { bookingid, booking } = await createBooking();

    const response = await bookingClient.partialUpdateBooking(
      bookingid,
      { lastname: `${booking.lastname}-basic` },
      { basic: { username: ENV.apiUsername, password: ENV.apiPassword } },
    );

    const body = await expectJson(response, 200);
    expect(body).toEqual({ ...booking, lastname: `${booking.lastname}-basic` });
  });

  test('delete a booking and verify it no longer exists', { tag: ['@smoke', '@regression'] }, async ({
    bookingClient,
    createBooking,
    authToken,
  }) => {
    const { bookingid } = await createBooking();

    const deleteResponse = await bookingClient.deleteBooking(bookingid, { token: authToken });
    // Restful-Booker documents 201 Created for a successful delete (see docs/API_OBSERVATIONS.md)
    expect(deleteResponse.status()).toBe(201);

    const getResponse = await bookingClient.getBooking(bookingid);
    expect(getResponse.status()).toBe(404);

    const ids = (await expectJson(await bookingClient.getBookingIds(), 200)) as BookingIdEntry[];
    expect(ids).not.toContainEqual({ bookingid });
  });
});
