import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string({ error: 'Booking ID is required' }).uuid('Invalid booking ID format'),
});

export const bookEventSchema = z.object({
  tickets: z
    .number({ error: 'tickets must be a whole number' })
    .int('tickets must be a whole number')
    .min(1, 'tickets must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'seats must be a whole number' })
    .int('seats must be a whole number')
    .min(1, 'seats must be at least 1'),
});

export type BookEventInput = z.infer<typeof bookEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
