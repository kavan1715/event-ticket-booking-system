import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppError, errorHandler } from '../src/middlewares/errorHandler';
import { createRequestLogger } from '../src/middlewares/requestLogger';

describe('Middleware behavior', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('errorHandler returns custom statusCode and message for AppError', async () => {
    const app = express();
    app.get('/fail-operational', () => {
      throw new AppError('Validation failed', 400);
    });
    app.use(errorHandler);

    const response = await request(app).get('/fail-operational');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Validation failed',
    });
  });

  it('errorHandler hides internal details in production for unexpected errors', async () => {
    process.env.NODE_ENV = 'production';
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const app = express();
    app.get('/fail-unexpected', () => {
      throw new Error('Sensitive database connection string');
    });
    app.use(errorHandler);

    const response = await request(app).get('/fail-unexpected');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Internal server error',
    });
    expect(consoleErrorSpy).toHaveBeenCalledOnce();
    consoleErrorSpy.mockRestore();
  });

  it('createRequestLogger logs method, URL, status code, and duration outside test env', async () => {
    process.env.NODE_ENV = 'development';
    const writer = vi.fn();

    const app = express();
    app.use(createRequestLogger(writer));
    app.get('/ping', (_req, res) => {
      res.status(200).json({ ok: true });
    });

    await request(app).get('/ping');

    expect(writer).toHaveBeenCalledOnce();
    expect(writer.mock.calls[0][0]).toMatch(/GET \/ping 200 - \d+ms/);
  });
});
