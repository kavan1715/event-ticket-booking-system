import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { disconnectDatabase, getPrismaClient } from '../config/database';
import { resetDatabase } from './helpers/resetDatabase';

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

describe('Bookings, Seat Inventory & Cancellation Integration (Phase 3)', () => {
  const app = createApp();
  const prisma = getPrismaClient();

  async function createAuthUser(role: 'USER' | 'ADMIN', suffix: string) {
    const email = `${role.toLowerCase()}-book-${suffix}@example.com`;
    const password = 'StrongPassword123!';

    const registerRes = await request(app).post('/api/auth/register').send({
      name: `${role} ${suffix}`,
      email,
      password,
    });

    const userId = registerRes.body.data.user.id as string;

    if (role === 'USER') {
      return { token: registerRes.body.data.token as string, userId, email };
    }

    await prisma.user.update({
      where: { email },
      data: { role: 'ADMIN' },
    });

    const loginRes = await request(app).post('/api/auth/login').send({ email, password });
    return { token: loginRes.body.data.token as string, userId, email };
  }

  async function seedEvent(overrides: {
    eventCode: string;
    name?: string;
    dateTime?: Date;
    ticketPrice?: number;
    availableSeats?: number;
  }) {
    return prisma.event.create({
      data: {
        eventCode: overrides.eventCode,
        name: overrides.name ?? 'Sample Concert',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: overrides.dateTime ?? daysFromNow(10),
        ticketPrice: overrides.ticketPrice ?? 49.99,
        availableSeats: overrides.availableSeats ?? 10,
      },
    });
  }

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDatabase();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores CONFIRMED record, and decrements seatsAvailable', async () => {
      const { token, userId } = await createAuthUser('USER', 'success');
      const event = await seedEvent({
        eventCode: 'BOOK-001',
        ticketPrice: 49.99,
        availableSeats: 10,
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data.booking).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          userId,
          eventId: event.id,
          tickets: 2,
          status: 'CONFIRMED',
          bookedAt: expect.any(String),
        }),
      );
      expect(Number(response.body.data.booking.totalPrice)).toBe(99.98);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(8);
    });

    it('rejects non-integer, zero, negative, or missing ticket counts with 400 and leaves seats unchanged', async () => {
      const { token } = await createAuthUser('USER', 'bad-qty');
      const event = await seedEvent({ eventCode: 'BOOK-002', availableSeats: 10 });

      for (const body of [{ tickets: 1.5 }, { tickets: 0 }, { tickets: -2 }, {}]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send(body);

        expect(res.status).toBe(400);
        expect(res.body.status).toBe('error');
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.availableSeats).toBe(10);
    });

    it('rejects booking more tickets than available or when sold out without changing seatsAvailable', async () => {
      const { token } = await createAuthUser('USER', 'oversell');
      const limitedEvent = await seedEvent({ eventCode: 'BOOK-003', availableSeats: 3 });
      const soldOutEvent = await seedEvent({ eventCode: 'BOOK-004', availableSeats: 0 });

      const overRes = await request(app)
        .post(`/api/events/${limitedEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 5 });

      expect([400, 409]).toContain(overRes.status);
      expect(overRes.body.status).toBe('error');

      const afterOver = await prisma.event.findUnique({ where: { id: limitedEvent.id } });
      expect(afterOver?.availableSeats).toBe(3);

      const soldOutRes = await request(app)
        .post(`/api/events/${soldOutEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect([400, 409]).toContain(soldOutRes.status);
      const afterSoldOut = await prisma.event.findUnique({ where: { id: soldOutEvent.id } });
      expect(afterSoldOut?.availableSeats).toBe(0);
    });

    it('rejects booking a past event with 400 Bad Request', async () => {
      const { token } = await createAuthUser('USER', 'past');
      const pastEvent = await seedEvent({
        eventCode: 'BOOK-PAST-001',
        dateTime: daysFromNow(-1),
        availableSeats: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');

      const unchangedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchangedEvent?.availableSeats).toBe(20);
    });

    it('returns 404 for unknown event ID and 401 when unauthenticated', async () => {
      const { token } = await createAuthUser('USER', 'missing-unauth');
      const event = await seedEvent({ eventCode: 'BOOK-005', availableSeats: 10 });

      const unauthRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 1 });
      expect(unauthRes.status).toBe(401);

      const notFoundRes = await request(app)
        .post('/api/events/00000000-0000-0000-0000-000000000000/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and increases seatsAvailable', async () => {
      const { token: adminToken } = await createAuthUser('ADMIN', 'seats-admin');
      const event = await seedEvent({ eventCode: 'SEATS-001', availableSeats: 15 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.event.seatsAvailable).toBe(65);

      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated?.availableSeats).toBe(65);
    });

    it('rejects non-integer or <= 0 seats with 400 and rejects non-admin USER with 403', async () => {
      const { token: adminToken } = await createAuthUser('ADMIN', 'seats-val-admin');
      const { token: userToken } = await createAuthUser('USER', 'seats-val-user');
      const event = await seedEvent({ eventCode: 'SEATS-002', availableSeats: 20 });

      for (const body of [{ seats: 0 }, { seats: -10 }, { seats: 5.5 }, {}]) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(body);
        expect(badRes.status).toBe(400);
      }

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(forbiddenRes.status).toBe(403);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details ordered newest first', async () => {
      const unauthRes = await request(app).get('/api/bookings/me');
      expect(unauthRes.status).toBe(401);

      const userA = await createAuthUser('USER', 'history-a');
      const userB = await createAuthUser('USER', 'history-b');
      const event1 = await seedEvent({ eventCode: 'HIST-001', name: 'First Concert' });
      const event2 = await seedEvent({ eventCode: 'HIST-002', name: 'Second Conference' });

      const firstBook = await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 1 });
      expect(firstBook.status).toBe(201);

      await new Promise((resolve) => setTimeout(resolve, 25));

      const secondBook = await request(app)
        .post(`/api/events/${event2.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 2 });
      expect(secondBook.status).toBe(201);

      await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ tickets: 3 });

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.status).toBe('success');

      const bookings = myBookingsRes.body.data.bookings as Array<{
        userId: string;
        eventId: string;
        event: { eventCode: string; name: string };
      }>;
      expect(bookings).toHaveLength(2);
      expect(bookings.every((b) => b.userId === userA.userId)).toBe(true);
      expect(bookings.map((b) => b.event.eventCode)).toEqual(['HIST-002', 'HIST-001']);
      expect(bookings[0].event.name).toBe('Second Conference');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows booking owner to cancel before event starts and restores seatsAvailable', async () => {
      const owner = await createAuthUser('USER', 'cancel-owner');
      const event = await seedEvent({ eventCode: 'CANCEL-001', availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 4 });
      expect(bookRes.status).toBe(201);

      const bookingId = bookRes.body.data.booking.id as string;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('success');
      expect(cancelRes.body.data.booking.status).toBe('CANCELLED');

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.availableSeats).toBe(10);
    });

    it('rejects cancellation by a different user with 403 Forbidden', async () => {
      const owner = await createAuthUser('USER', 'cancel-owner-2');
      const otherUser = await createAuthUser('USER', 'cancel-other');
      const event = await seedEvent({ eventCode: 'CANCEL-002', availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const bookingId = bookRes.body.data.booking.id as string;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUser.token}`);

      expect(cancelRes.status).toBe(403);

      const dbBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
      expect(dbBooking?.status).toBe('CONFIRMED');
      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.availableSeats).toBe(8);
    });

    it('rejects cancelling an already cancelled booking without restoring seats twice', async () => {
      const owner = await createAuthUser('USER', 'cancel-twice');
      const event = await seedEvent({ eventCode: 'CANCEL-003', availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 3 });
      expect(bookRes.status).toBe(201);

      const bookingId = bookRes.body.data.booking.id as string;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect([400, 409]).toContain(secondCancel.status);

      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.availableSeats).toBe(10);
    });

    it('rejects cancelling a booking once the event has already started with 400 Bad Request', async () => {
      const owner = await createAuthUser('USER', 'cancel-started');
      const event = await seedEvent({
        eventCode: 'CANCEL-004',
        dateTime: daysFromNow(2),
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const bookingId = bookRes.body.data.booking.id as string;

      // Simulate time passing so the event has started
      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: daysFromNow(-1) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);

      expect(cancelRes.status).toBe(400);

      const dbBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
      expect(dbBooking?.status).toBe('CONFIRMED');
    });
  });
});
