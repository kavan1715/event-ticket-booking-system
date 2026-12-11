import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { disconnectDatabase, getPrismaClient } from '../config/database';
import { resetDatabase } from './helpers/resetDatabase';

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events CRUD & Search Integration (Phase 2)', () => {
  const app = createApp();
  const prisma = getPrismaClient();

  async function createAuthToken(role: 'USER' | 'ADMIN', suffix: string): Promise<string> {
    const email = `${role.toLowerCase()}-${suffix}@example.com`;
    const password = 'StrongPassword123!';

    const registerRes = await request(app).post('/api/auth/register').send({
      name: `${role} ${suffix}`,
      email,
      password,
    });

    if (role === 'USER') {
      return registerRes.body.data.token as string;
    }

    await prisma.user.update({
      where: { email },
      data: { role: 'ADMIN' },
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password,
    });

    return loginRes.body.data.token as string;
  }

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDatabase();
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create an event and returns 201', async () => {
      const adminToken = await createAuthToken('ADMIN', 'create');
      const eventDate = daysFromNowIso(10);

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-ROCK-001',
          name: 'Midnight Rock Concert',
          description: 'Live stadium rock performance',
          venue: 'Grand Arena',
          category: 'concert',
          dateTime: eventDate,
          ticketPrice: 75.5,
          seatsAvailable: 200,
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data.event).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          eventCode: 'EVT-ROCK-001',
          name: 'Midnight Rock Concert',
          venue: 'Grand Arena',
          category: 'concert',
          seatsAvailable: 200,
        }),
      );
      expect(Number(response.body.data.event.ticketPrice)).toBe(75.5);
    });

    it('rejects unauthenticated requests with 401 and USER requests with 403', async () => {
      const userToken = await createAuthToken('USER', 'forbidden');
      const payload = {
        eventCode: 'EVT-UNAUTH-001',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: daysFromNowIso(5),
        ticketPrice: 120,
        seatsAvailable: 100,
      };

      const unauthRes = await request(app).post('/api/events').send(payload);
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(userRes.status).toBe(403);
      expect(userRes.body.status).toBe('error');
    });

    it('rejects duplicate eventCode with 409 Conflict and a clear error message', async () => {
      const adminToken = await createAuthToken('ADMIN', 'dup');

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP-001',
          name: 'Original Show',
          venue: 'City Theatre',
          category: 'theatre',
          dateTime: daysFromNowIso(7),
          ticketPrice: 50,
          seatsAvailable: 80,
        });

      const duplicateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP-001',
          name: 'Duplicate Code Show',
          venue: 'Other Theatre',
          category: 'theatre',
          dateTime: daysFromNowIso(9),
          ticketPrice: 60,
          seatsAvailable: 90,
        });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body).toEqual(
        expect.objectContaining({
          status: 'error',
          message: expect.stringMatching(/eventCode|event code|already exists/i),
        }),
      );
    });

    it('rejects invalid payloads (negative price, negative seats, missing fields) with 400 Bad Request', async () => {
      const adminToken = await createAuthToken('ADMIN', 'invalid');

      const negativePriceRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD-001',
          name: 'Bad Price Event',
          venue: 'Arena',
          category: 'concert',
          dateTime: daysFromNowIso(4),
          ticketPrice: -10,
          seatsAvailable: 50,
        });
      expect(negativePriceRes.status).toBe(400);

      const negativeSeatsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD-002',
          name: 'Bad Seats Event',
          venue: 'Arena',
          category: 'concert',
          dateTime: daysFromNowIso(4),
          ticketPrice: 25,
          seatsAvailable: -5,
        });
      expect(negativeSeatsRes.status).toBe(400);

      const missingFieldsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD-003',
        });
      expect(missingFieldsRes.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication and returns only upcoming events ordered chronologically', async () => {
      const unauthRes = await request(app).get('/api/events');
      expect(unauthRes.status).toBe(401);

      const adminToken = await createAuthToken('ADMIN', 'list-admin');
      const userToken = await createAuthToken('USER', 'list-user');

      // Seed a past event directly in DB and two upcoming events out of order
      await prisma.event.create({
        data: {
          eventCode: 'EVT-PAST-001',
          name: 'Past Symphony',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          ticketPrice: 40,
          availableSeats: 50,
        },
      });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-LATER-002',
          name: 'Later Conference',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: daysFromNowIso(15),
          ticketPrice: 150,
          seatsAvailable: 300,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-SOON-001',
          name: 'Sooner Match',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: daysFromNowIso(3),
          ticketPrice: 60,
          seatsAvailable: 500,
        });

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.status).toBe('success');
      const events = listRes.body.data.events as Array<{ eventCode: string }>;
      expect(events).toHaveLength(2);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-SOON-001', 'EVT-LATER-002']);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters events by name, venue, category, date range, price range, and combined criteria', async () => {
      const unauthRes = await request(app).get('/api/events/search?name=Jazz');
      expect(unauthRes.status).toBe(401);

      const adminToken = await createAuthToken('ADMIN', 'search-admin');
      const userToken = await createAuthToken('USER', 'search-user');

      const seedEvents = [
        {
          eventCode: 'EVT-JAZZ-001',
          name: 'Smooth Jazz Night',
          venue: 'Blue Note Hall',
          category: 'concert',
          dateTime: daysFromNowIso(5),
          ticketPrice: 45,
          seatsAvailable: 100,
        },
        {
          eventCode: 'EVT-TECH-002',
          name: 'Cloud Architecture Conf',
          venue: 'Metro Convention Hall',
          category: 'conference',
          dateTime: daysFromNowIso(12),
          ticketPrice: 220,
          seatsAvailable: 250,
        },
        {
          eventCode: 'EVT-PLAY-003',
          name: 'Hamlet Live',
          venue: 'Royal Blue Theatre',
          category: 'theatre',
          dateTime: daysFromNowIso(25),
          ticketPrice: 85,
          seatsAvailable: 120,
        },
      ];

      for (const evt of seedEvents) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }

      // Filter by partial case-insensitive name
      const byNameRes = await request(app)
        .get('/api/events/search')
        .query({ name: 'jazz' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byNameRes.status).toBe(200);
      expect(byNameRes.body.data.events).toHaveLength(1);
      expect(byNameRes.body.data.events[0].eventCode).toBe('EVT-JAZZ-001');

      // Filter by partial case-insensitive venue
      const byVenueRes = await request(app)
        .get('/api/events/search')
        .query({ venue: 'blue' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueRes.status).toBe(200);
      expect(byVenueRes.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-JAZZ-001',
        'EVT-PLAY-003',
      ]);

      // Filter by category
      const byCategoryRes = await request(app)
        .get('/api/events/search')
        .query({ category: 'conference' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategoryRes.status).toBe(200);
      expect(byCategoryRes.body.data.events).toHaveLength(1);
      expect(byCategoryRes.body.data.events[0].eventCode).toBe('EVT-TECH-002');

      // Filter by date range
      const byDateRes = await request(app)
        .get('/api/events/search')
        .query({ startDate: daysFromNowIso(8), endDate: daysFromNowIso(18) })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRes.status).toBe(200);
      expect(byDateRes.body.data.events).toHaveLength(1);
      expect(byDateRes.body.data.events[0].eventCode).toBe('EVT-TECH-002');

      // Filter by price range + venue combined
      const combinedRes = await request(app)
        .get('/api/events/search')
        .query({ venue: 'blue', minPrice: 60, maxPrice: 100 })
        .set('Authorization', `Bearer ${userToken}`);
      expect(combinedRes.status).toBe(200);
      expect(combinedRes.body.data.events).toHaveLength(1);
      expect(combinedRes.body.data.events[0].eventCode).toBe('EVT-PLAY-003');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows ADMIN to update event details and keep own eventCode', async () => {
      const adminToken = await createAuthToken('ADMIN', 'update-admin');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-UPD-001',
          name: 'Initial Title',
          venue: 'Main Hall',
          category: 'conference',
          dateTime: daysFromNowIso(6),
          ticketPrice: 90,
          seatsAvailable: 100,
        });
      const eventId = createRes.body.data?.event?.id as string;

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-UPD-001',
          name: 'Updated Keynote Title',
          ticketPrice: 110,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.event.name).toBe('Updated Keynote Title');
      expect(updateRes.body.data.event.eventCode).toBe('EVT-UPD-001');
      expect(Number(updateRes.body.data.event.ticketPrice)).toBe(110);
    });

    it('rejects updating eventCode to another existing eventCode with 409 Conflict and missing ID with 404', async () => {
      const adminToken = await createAuthToken('ADMIN', 'update-dup');

      const firstRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-FIRST-001',
          name: 'First Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: daysFromNowIso(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      const secondRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-SECOND-002',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'concert',
          dateTime: daysFromNowIso(8),
          ticketPrice: 65,
          seatsAvailable: 100,
        });

      const secondId = secondRes.body.data?.event?.id as string;
      expect(firstRes.status).toBe(201);

      const conflictRes = await request(app)
        .put(`/api/events/${secondId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-FIRST-001' });
      expect(conflictRes.status).toBe(409);

      const notFoundRes = await request(app)
        .put('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows ADMIN to delete an event and rejects non-admin with 403 Forbidden', async () => {
      const adminToken = await createAuthToken('ADMIN', 'del-admin');
      const userToken = await createAuthToken('USER', 'del-user');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DEL-001',
          name: 'Removable Event',
          venue: 'Small Stage',
          category: 'theatre',
          dateTime: daysFromNowIso(4),
          ticketPrice: 35,
          seatsAvailable: 40,
        });
      const eventId = createRes.body.data?.event?.id as string;

      const userDelRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDelRes.status).toBe(403);

      const adminDelRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect([200, 204]).toContain(adminDelRes.status);

      if (eventId) {
        const deletedRecord = await prisma.event.findUnique({ where: { id: eventId } });
        expect(deletedRecord).toBeNull();
      }
    });
  });
});
