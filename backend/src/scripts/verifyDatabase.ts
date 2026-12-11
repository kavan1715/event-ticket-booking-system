import { disconnectDatabase, verifyDatabaseConnection } from '../config/database';

async function main(): Promise<void> {
  try {
    await verifyDatabaseConnection();
    console.log('Database connection verified successfully.');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Database connection verification failed.';
    console.error(message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

void main();
