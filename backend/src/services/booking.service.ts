import { getPrismaClient } from '../config/database';
import {
  type Booking,
  BookingStatus,
  type Event,
  Prisma,
  type PrismaClient,
} from '../generated/prisma/client';
import { AppError } from '../middlewares/errorHandler';
import { type EventDto, toEventDto } from './event.service';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  updatedAt: Date;
  event: EventDto;
}

type BookingWithEvent = Booking & { event: Event };

function toBookingDto(booking: BookingWithEvent): BookingDto {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice.toFixed(2)),
    status: booking.status,
    bookedAt: booking.bookedAt,
    updatedAt: booking.updatedAt,
    event: toEventDto(booking.event),
  };
}

export class BookingService {
  constructor(private readonly prisma: PrismaClient = getPrismaClient()) {}

  async bookEvent(userId: string, eventId: string, tickets: number): Promise<BookingDto> {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime <= new Date()) {
        throw new AppError('Cannot book tickets for an event that has already started or passed', 400);
      }

      const decremented = await tx.event.updateMany({
        where: {
          id: eventId,
          availableSeats: { gte: tickets },
        },
        data: {
          availableSeats: { decrement: tickets },
        },
      });

      if (decremented.count === 0) {
        throw new AppError(
          `Not enough seats available. Requested ${tickets}, remaining ${event.availableSeats}`,
          409,
        );
      }

      const totalPrice = new Prisma.Decimal(event.ticketPrice).mul(tickets);

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: {
          event: true,
        },
      });

      return toBookingDto(booking);
    });
  }

  async addSeatsToEvent(eventId: string, seats: number): Promise<EventDto> {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        availableSeats: { increment: seats },
      },
    });

    return toEventDto(updated);
  }

  async getUserBookings(userId: string): Promise<BookingDto[]> {
    const bookings = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });

    return bookings.map(toBookingDto);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('Forbidden: you can only cancel your own booking', 403);
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new AppError('Booking has already been cancelled', 400);
      }

      if (booking.event.dateTime <= new Date()) {
        throw new AppError('Cannot cancel a booking after the event has started', 400);
      }

      const updatedResult = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
        },
      });

      if (updatedResult.count === 0) {
        throw new AppError('Booking has already been cancelled', 400);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: { increment: booking.tickets },
        },
      });

      const cancelledBooking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });

      return toBookingDto(cancelledBooking);
    });
  }
}

export const bookingService = new BookingService();
