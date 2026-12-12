import cors, { type CorsOptions } from 'cors';
import express, { type Express } from 'express';
import { getAllowedOrigins } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { requestLogger } from './middlewares/requestLogger';
import { apiRouter } from './routes';

function buildCorsOptions(): CorsOptions {
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
    return { origin: '*' };
  }

  return {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalized = origin.replace(/\/+$/, '');
      callback(null, allowedOrigins.includes(normalized));
    },
    credentials: true,
  };
}

/**
 * Builds and configures the Express application instance without binding a network port.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors(buildCorsOptions()));
  app.use(express.json());
  app.use(requestLogger);

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
