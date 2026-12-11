import type { Request, Response } from 'express';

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
