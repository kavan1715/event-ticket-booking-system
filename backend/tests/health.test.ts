import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('Health Check & Core Error Handling', () => {
  const app = createApp();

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

  it('GET /api/unknown-route should return 404 JSON error from centralized error handler', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Route not found: GET /api/unknown-route',
    });
  });
});
