import { getPrismaClient } from '../config/database';
import { type Event, Prisma, type PrismaClient } from '../generated/prisma/client';
import { AppError } from '../middlewares/errorHandler';
import type {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validations/event.validation';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  description: string | null;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: Number(event.ticketPrice.toFixed(2)),
    seatsAvailable: event.availableSeats,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

function toPrismaDecimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value.toFixed(2));
}

export class EventService {
  constructor(private readonly prisma: PrismaClient = getPrismaClient()) {}

  private async findEventOrThrow(id: string): Promise<Event> {
    const existing = await this.prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }
    return existing;
  }

  private async ensureUniqueEventCode(eventCode: string): Promise<void> {
    const existing = await this.prisma.event.findUnique({ where: { eventCode } });
    if (existing) {
      throw new AppError(`Event with eventCode "${eventCode}" already exists`, 409);
    }
  }

  private handleKnownPrismaError(error: unknown, eventCode?: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new AppError(`Event with eventCode "${eventCode ?? ''}" already exists`, 409);
      }
      if (error.code === 'P2003') {
        throw new AppError('Cannot delete event with existing bookings', 409);
      }
    }
    throw error;
  }

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    await this.ensureUniqueEventCode(input.eventCode);

    try {
      const event = await this.prisma.event.create({
        data: {
          eventCode: input.eventCode,
          name: input.name,
          description: input.description ?? null,
          venue: input.venue,
          category: input.category,
          dateTime: input.dateTime,
          ticketPrice: toPrismaDecimal(input.ticketPrice),
          availableSeats: input.seatsAvailable,
        },
      });

      return toEventDto(event);
    } catch (error) {
      return this.handleKnownPrismaError(error, input.eventCode);
    }
  }

  async getUpcomingEvents(): Promise<EventDto[]> {
    const events = await this.prisma.event.findMany({
      where: {
        dateTime: { gt: new Date() },
      },
      orderBy: { dateTime: 'asc' },
    });

    return events.map(toEventDto);
  }

  async searchEvents(filters: SearchEventsQuery): Promise<EventDto[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue, mode: 'insensitive' };
    }
    if (filters.category) {
      where.category = { equals: filters.category, mode: 'insensitive' };
    }
    if (filters.startDate !== undefined || filters.endDate !== undefined) {
      where.dateTime = {
        ...(filters.startDate !== undefined ? { gte: filters.startDate } : {}),
        ...(filters.endDate !== undefined ? { lte: filters.endDate } : {}),
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: toPrismaDecimal(filters.minPrice) } : {}),
        ...(filters.maxPrice !== undefined ? { lte: toPrismaDecimal(filters.maxPrice) } : {}),
      };
    }

    const events = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });

    return events.map(toEventDto);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.findEventOrThrow(id);

    if (input.eventCode !== undefined && input.eventCode !== existing.eventCode) {
      await this.ensureUniqueEventCode(input.eventCode);
    }

    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
          ...(input.ticketPrice !== undefined
            ? { ticketPrice: toPrismaDecimal(input.ticketPrice) }
            : {}),
          ...(input.seatsAvailable !== undefined
            ? { availableSeats: input.seatsAvailable }
            : {}),
        },
      });

      return toEventDto(updated);
    } catch (error) {
      return this.handleKnownPrismaError(error, input.eventCode);
    }
  }

  async deleteEvent(id: string): Promise<void> {
    await this.findEventOrThrow(id);

    try {
      await this.prisma.event.delete({ where: { id } });
    } catch (error) {
      this.handleKnownPrismaError(error);
    }
  }
}

export const eventService = new EventService();
