import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { AppError } from '../middlewares/errorHandler';
import { getDatabaseUrl } from './env';

export interface DatabasePingClient {
  $queryRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
}

const globalForPrisma = globalThis as typeof globalThis & {
  prismaClient?: PrismaClient;
};

/**
 * Returns the single reusable PrismaClient instance configured with the PostgreSQL adapter.
 */
export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prismaClient) {
    const adapter = new PrismaPg({
      connectionString: getDatabaseUrl(),
    });
    globalForPrisma.prismaClient = new PrismaClient({ adapter });
  }

  return globalForPrisma.prismaClient;
}

/**
 * Verifies PostgreSQL connectivity using a lightweight query without exposing credentials.
 */
export async function verifyDatabaseConnection(
  client: DatabasePingClient = getPrismaClient(),
): Promise<void> {
  try {
    await client.$queryRaw`SELECT 1`;
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : 'UNKNOWN';
      console.error(`PostgreSQL connectivity check failed (code: ${errorCode}).`);
    }

    throw new AppError('Database unavailable: unable to connect to PostgreSQL', 503);
  }
}

/**
 * Closes the shared PrismaClient connection cleanly.
 */
export async function disconnectDatabase(): Promise<void> {
  if (globalForPrisma.prismaClient) {
    await globalForPrisma.prismaClient.$disconnect();
    globalForPrisma.prismaClient = undefined;
  }
}

/**
 * Clears the cached PrismaClient reference during isolated unit tests.
 */
export function resetPrismaClientForTests(): void {
  globalForPrisma.prismaClient = undefined;
}
