import type { NextFunction, Request, Response } from 'express';
import { eventService, type EventService } from '../services/event.service';
import { validateSchema } from '../utils/validate';
import {
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validations/event.validation';

export class EventController {
  constructor(private readonly service: EventService = eventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = validateSchema(createEventSchema, req.body);
      const event = await this.service.createEvent(payload);

      res.status(201).json({
        status: 'success',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  };

  listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.service.getUpcomingEvents();

      res.status(200).json({
        status: 'success',
        data: { events },
      });
    } catch (error) {
      next(error);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = validateSchema(searchEventsQuerySchema, req.query);
      const events = await this.service.searchEvents(query);

      res.status(200).json({
        status: 'success',
        data: { events },
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = validateSchema(eventIdParamSchema, req.params);
      const payload = validateSchema(updateEventSchema, req.body);
      const event = await this.service.updateEvent(id, payload);

      res.status(200).json({
        status: 'success',
        data: { event },
      });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = validateSchema(eventIdParamSchema, req.params);
      await this.service.deleteEvent(id);

      res.status(200).json({
        status: 'success',
        message: 'Event deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}

export const eventController = new EventController();
