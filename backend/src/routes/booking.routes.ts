import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';

const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.getMyBookings);
bookingRouter.post('/:id/cancel', bookingController.cancelBooking);

export { bookingRouter };
