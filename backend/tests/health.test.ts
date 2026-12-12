import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import * as database from '../src/config/database';
import { AppError } from '../src/middlewares/errorHandler';

describe('Health Check & Core Error Handling', () => {
  const originalFrontendUrl = process.env.FRONTEND_URL;
  const app = createApp();

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalFrontendUrl === undefined) {
      delete process.env.FRONTEND_URL;
    } else {
      process.env.FRONTEND_URL = originalFrontendUrl;
    }
  });

  it('GET /api/health should return 200 and backend status JSON', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        message: 'Event Ticket Booking API is running',
        timestamp: expect.any(String),
      }),
    );
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });

  it('GET /api/health/db should return 200 when database connection succeeds', async () => {
    vi.spyOn(database, 'verifyDatabaseConnection').mockResolvedValue();

    const response = await request(app).get('/api/health/db');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        database: 'connected',
        timestamp: expect.any(String),
      }),
    );
  });

  it('GET /api/health/db should return 503 without leaking credentials when database is unavailable', async () => {
    vi.spyOn(database, 'verifyDatabaseConnection').mockRejectedValue(
      new AppError('Database unavailable: unable to connect to PostgreSQL', 503),
    );

    const response = await request(app).get('/api/health/db');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Database unavailable: unable to connect to PostgreSQL',
    });
  });

  it('GET /api/unknown-route should return 404 JSON error from centralized error handler', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Route not found: GET /api/unknown-route',
    });
  });

  it('allows wildcard CORS when FRONTEND_URL is unset and restricts to configured origins when set', async () => {
    delete process.env.FRONTEND_URL;
    const openApp = createApp();
    const openRes = await request(openApp).get('/api/health').set('Origin', 'https://any-site.com');
    expect(openRes.headers['access-control-allow-origin']).toBe('*');

    process.env.FRONTEND_URL = 'https://eventhub.vercel.app/, http://localhost:5173';
    const restrictedApp = createApp();

    const allowedRes = await request(restrictedApp)
      .get('/api/health')
      .set('Origin', 'https://eventhub.vercel.app');
    expect(allowedRes.headers['access-control-allow-origin']).toBe('https://eventhub.vercel.app');

    const blockedRes = await request(restrictedApp)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
  });
});
