import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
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
eventRouter.post('/:id/book', bookingController.bookEvent);
eventRouter.post('/:id/add-seats', authorize(UserRole.ADMIN), bookingController.addSeats);

export { eventRouter };
