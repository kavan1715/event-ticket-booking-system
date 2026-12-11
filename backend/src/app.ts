import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { requestLogger } from './middlewares/requestLogger';
import { apiRouter } from './routes';

/**
 * Builds and configures the Express application instance without binding a network port.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
