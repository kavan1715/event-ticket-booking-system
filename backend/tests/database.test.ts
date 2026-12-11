import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDatabaseUrl } from '../src/config/env';
import { getPrismaClient, resetPrismaClientForTests, verifyDatabaseConnection } from '../src/config/database';
import { AppError } from '../src/middlewares/errorHandler';

describe('Database configuration & Prisma client', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;

  afterEach(() => {
    resetPrismaClientForTests();
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
  });

  it('getDatabaseUrl returns DATABASE_URL when configured', () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/event_booking_db?schema=public';

    expect(getDatabaseUrl()).toBe(
      'postgresql://user:pass@localhost:5432/event_booking_db?schema=public',
    );
  });

  it('getDatabaseUrl throws a clear error when DATABASE_URL is missing or blank', () => {
    delete process.env.DATABASE_URL;
    expect(() => getDatabaseUrl()).toThrowError(/DATABASE_URL/i);

    process.env.DATABASE_URL = '   ';
    expect(() => getDatabaseUrl()).toThrowError(/DATABASE_URL/i);
  });

  it('getPrismaClient returns a single reusable PrismaClient instance', () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/event_booking_db?schema=public';

    const firstInstance = getPrismaClient();
    const secondInstance = getPrismaClient();

    expect(firstInstance).toBe(secondInstance);
  });

  it('verifyDatabaseConnection resolves when PostgreSQL responds to SELECT 1', async () => {
    const mockClient = {
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    };

    await expect(verifyDatabaseConnection(mockClient)).resolves.toBeUndefined();
    expect(mockClient.$queryRaw).toHaveBeenCalledOnce();
  });

  it('verifyDatabaseConnection throws 503 AppError without exposing credentials on failure', async () => {
    const mockClient = {
      $queryRaw: vi
        .fn()
        .mockRejectedValue(
          new Error('connect ECONNREFUSED postgresql://secretuser:supersecret@localhost:5432/db'),
        ),
    };

    let caughtError: unknown;
    try {
      await verifyDatabaseConnection(mockClient);
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(AppError);
    expect((caughtError as AppError).statusCode).toBe(503);
    expect((caughtError as AppError).message).toBe(
      'Database unavailable: unable to connect to PostgreSQL',
    );
    expect((caughtError as AppError).message).not.toContain('supersecret');
    expect((caughtError as AppError).message).not.toContain('secretuser');
  });
});
