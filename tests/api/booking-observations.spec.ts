import { test, expect } from '../../src/fixtures/api.fixtures';
import { buildBooking } from '../../src/api/bookingFactory';
import { expectCreateBookingShape, expectJson } from '../../src/api/assertions';

test.describe('Booking API - observed behaviour', () => {
  test('checkout date before checkin date is accepted', { tag: '@observation' }, async ({ bookingClient, trackForCleanup }) => {
    const payload = buildBooking({ bookingdates: { checkin: '2027-02-10', checkout: '2027-02-01' } });

    const body = await expectJson(await bookingClient.createBooking(payload), 200);
    expectCreateBookingShape(body);
    trackForCleanup(body.bookingid);

    test.info().annotations.push({ type: 'observation', description: 'Booking with checkout < checkin was created' });
    expect(body.booking.bookingdates).toEqual(payload.bookingdates);
  });

  test('non-numeric totalprice is silently stored as null', { tag: '@observation' }, async ({ bookingClient, trackForCleanup }) => {
    const payload = { ...buildBooking(), totalprice: 'one hundred' };

    const response = await bookingClient.createBooking(payload);
    const body = (await expectJson(response, 200)) as { bookingid: number; booking: { totalprice: unknown } };
    trackForCleanup(body.bookingid);

    test.info().annotations.push({ type: 'observation', description: 'Invalid totalprice accepted and stored as null' });
    expect(body.booking.totalprice).toBeNull();
  });

  test('deleting the same booking twice returns 405 the second time', { tag: '@observation' }, async ({
    bookingClient,
    createBooking,
    authToken,
  }) => {
    const { bookingid } = await createBooking();

    expect((await bookingClient.deleteBooking(bookingid, { token: authToken })).status()).toBe(201);
    expect((await bookingClient.deleteBooking(bookingid, { token: authToken })).status()).toBe(405);
  });
});
