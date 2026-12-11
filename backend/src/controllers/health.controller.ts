import type { NextFunction, Request, Response } from 'express';
import { verifyDatabaseConnection } from '../config/database';

/**
 * Returns the operational status of the backend API.
 */
export function getHealthStatus(_req: Request, res: Response): void {
  res.status(200).json({
    status: 'ok',
    message: 'Event Ticket Booking API is running',
    timestamp: new Date().toISOString(),
  });
}

/**
 * Verifies PostgreSQL connectivity and returns database readiness status.
 */
export async function getDatabaseHealthStatus(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await verifyDatabaseConnection();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}
