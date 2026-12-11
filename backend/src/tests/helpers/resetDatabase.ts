import { getPrismaClient } from '../../config/database';
import { getDatabaseUrl } from '../../config/env';

/**
 * Truncates all domain tables in the isolated test database before/after integration tests.
 */
export async function resetDatabase(): Promise<void> {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('resetDatabase() is restricted to NODE_ENV="test".');
  }

  const databaseUrl = getDatabaseUrl();
  if (!databaseUrl.includes('test')) {
    throw new Error(
      'resetDatabase() refused to run because DATABASE_URL does not target a test database.',
    );
  }

  const prisma = getPrismaClient();
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE;',
  );
}
