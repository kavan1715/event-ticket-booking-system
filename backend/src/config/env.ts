import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export interface EnvConfig {
  readonly nodeEnv: string;
  readonly port: number;
}

function parsePort(rawPort: string | undefined): number {
  const defaultPort = 5000;
  if (!rawPort) {
    return defaultPort;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
    throw new Error(`Invalid PORT value: "${rawPort}". Expected an integer between 1 and 65535.`);
  }

  return parsed;
}

export function getDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is missing or empty.');
  }

  return databaseUrl;
}

export const env: EnvConfig = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsePort(process.env.PORT),
});
