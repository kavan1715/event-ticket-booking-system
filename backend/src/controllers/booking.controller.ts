import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { bookingService, type BookingService } from '../services/booking.service';
import { validateSchema } from '../utils/validate';
import {
  addSeatsSchema,
  bookEventSchema,
  bookingIdParamSchema,
} from '../validations/booking.validation';
import { eventIdParamSchema } from '../validations/event.validation';

function requireAuthenticatedUserId(req: Request): string {
  if (!req.user?.userId) {
    throw new AppError('Authentication required', 401);
  }
  return req.user.userId;
}

export class BookingController {
  constructor(private readonly service: BookingService = bookingService) {}

  bookEvent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireAuthenticatedUserId(req);
      const { id: eventId } = validateSchema(eventIdParamSchema, req.params);
      const { tickets } = validateSchema(bookEventSchema, req.body);

      const booking = await this.service.bookEvent(userId, eventId, tickets);

      res.status(201).json({
        status: 'success',
        data: { booking },
      });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: eventId } = validateSchema(eventIdParamSchema, req.params);
      const { seats } = validateSchema(addSeatsSchema, req.body);

      const event = await this.service.addSeatsToEvent(eventId, seats);

      res.status(200).json({
        status: 'success',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  };

  getMyBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireAuthenticatedUserId(req);
      const bookings = await this.service.getUserBookings(userId);

      res.status(200).json({
        status: 'success',
        data: { bookings },
      });
    } catch (error) {
      next(error);
    }
  };

  cancelBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireAuthenticatedUserId(req);
      const { id: bookingId } = validateSchema(bookingIdParamSchema, req.params);

      const booking = await this.service.cancelBooking(userId, bookingId);

      res.status(200).json({
        status: 'success',
        data: { booking },
      });
    } catch (error) {
      next(error);
    }
  };
}

export const bookingController = new BookingController();
