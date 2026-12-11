import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { UserRole } from '../generated/prisma/client';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/search', eventController.search);
eventRouter.get('/', eventController.listUpcoming);
eventRouter.post('/', authorize(UserRole.ADMIN), eventController.create);
eventRouter.put('/:id', authorize(UserRole.ADMIN), eventController.update);
eventRouter.delete('/:id', authorize(UserRole.ADMIN), eventController.remove);

export { eventRouter };
