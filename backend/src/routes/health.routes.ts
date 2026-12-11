import { Router } from 'express';
import { getDatabaseHealthStatus, getHealthStatus } from '../controllers/health.controller';

const healthRouter = Router();

healthRouter.get('/', getHealthStatus);
healthRouter.get('/db', getDatabaseHealthStatus);

export { healthRouter };
