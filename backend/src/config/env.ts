import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const envFileName = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
const envFilePath = path.resolve(process.cwd(), envFileName);

if (fs.existsSync(envFilePath)) {
  dotenv.config({ path: envFilePath, quiet: true });
} else {
  dotenv.config({ quiet: true });
}

export interface EnvConfig {
  readonly nodeEnv: string;
  readonly port: number;
  readonly jwtSecret: string;
  readonly jwtExpiresIn: string;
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

export function getJwtSecret(): string {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is missing or empty.');
  }

  return jwtSecret;
}

export function getJwtExpiresIn(): string {
  return process.env.JWT_EXPIRES_IN?.trim() || '1d';
}

export function getAllowedOrigins(): string[] {
  const raw = process.env.FRONTEND_URL?.trim();
  if (!raw) {
    return [];
  }

  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

export const env: EnvConfig = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsePort(process.env.PORT),
  jwtSecret: process.env.JWT_SECRET?.trim() ?? '',
  jwtExpiresIn: getJwtExpiresIn(),
});
