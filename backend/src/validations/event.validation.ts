import { z } from 'zod';

const isoDateTimeSchema = z
  .string({ error: 'Valid event dateTime is required' })
  .trim()
  .min(1, 'Valid event dateTime is required')
  .transform((value, ctx) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'Invalid dateTime format' });
      return z.NEVER;
    }
    return parsed;
  });

function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

export const eventIdParamSchema = z.object({
  id: z.string({ error: 'Event ID is required' }).uuid('Invalid event ID format'),
});

export const createEventSchema = z.object({
  eventCode: z
    .string({ error: 'Event code is required' })
    .trim()
    .min(1, 'Event code is required')
    .max(50, 'Event code must not exceed 50 characters'),
  name: z
    .string({ error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters long')
    .max(150, 'Event name must not exceed 150 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must not exceed 2000 characters')
    .optional(),
  venue: z
    .string({ error: 'Venue is required' })
    .trim()
    .min(2, 'Venue must be at least 2 characters long')
    .max(150, 'Venue must not exceed 150 characters'),
  category: z
    .string({ error: 'Category is required' })
    .trim()
    .min(2, 'Category must be at least 2 characters long')
    .max(50, 'Category must not exceed 50 characters'),
  dateTime: isoDateTimeSchema,
  ticketPrice: z
    .number({ error: 'Ticket price must be a number' })
    .finite('Ticket price must be a finite number')
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ error: 'Seats available must be an integer' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const searchEventsQuerySchema = z
  .object({
    name: z.preprocess(emptyStringToUndefined, z.string().trim().min(1).optional()),
    venue: z.preprocess(emptyStringToUndefined, z.string().trim().min(1).optional()),
    category: z.preprocess(emptyStringToUndefined, z.string().trim().min(1).optional()),
    startDate: z.preprocess(emptyStringToUndefined, isoDateTimeSchema.optional()),
    endDate: z.preprocess(emptyStringToUndefined, isoDateTimeSchema.optional()),
    minPrice: z.preprocess(
      emptyStringToUndefined,
      z.coerce
        .number({ error: 'minPrice must be a valid number' })
        .finite('minPrice must be a finite number')
        .min(0, 'minPrice cannot be negative')
        .optional(),
    ),
    maxPrice: z.preprocess(
      emptyStringToUndefined,
      z.coerce
        .number({ error: 'maxPrice must be a valid number' })
        .finite('maxPrice must be a finite number')
        .min(0, 'maxPrice cannot be negative')
        .optional(),
    ),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: 'minPrice cannot be greater than maxPrice' },
  )
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.startDate <= data.endDate,
    { message: 'startDate cannot be later than endDate' },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
