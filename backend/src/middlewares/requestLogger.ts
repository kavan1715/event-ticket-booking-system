import type { NextFunction, Request, Response } from 'express';

export type LogWriter = (message: string) => void;

/**
 * Creates middleware that logs completed HTTP requests with method, path, status, and duration.
 */
export function createRequestLogger(writer: LogWriter = console.log) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();

    res.on('finish', () => {
      if (process.env.NODE_ENV === 'test') {
        return;
      }

      const durationMs = Date.now() - startTime;
      writer(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`);
    });

    next();
  };
}

export const requestLogger = createRequestLogger();
