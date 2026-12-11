import type { ZodType } from 'zod';
import { AppError } from '../middlewares/errorHandler';

/**
 * Parses and validates unknown input against a Zod schema, throwing a 400 AppError on failure.
 */
export function validateSchema<T>(schema: ZodType<T>, payload: unknown): T {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => (issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
      .join('; ');
    throw new AppError(details || 'Validation failed', 400);
  }

  return result.data;
}
