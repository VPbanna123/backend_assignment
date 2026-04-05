import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../shared/errors/AppError';

// ──────────────────────────────────────────────────
// Zod Validation Middleware
// ──────────────────────────────────────────────────

/**
 * Validates request body, query, or params against a Zod schema.
 *
 * Usage:
 *   router.post('/', validate(createRecordSchema, 'body'), controller.create)
 *   router.get('/', validate(listQuerySchema, 'query'), controller.list)
 */
export const validate = (
  schema: ZodSchema,
  source: 'body' | 'query' | 'params' = 'body',
) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const result = schema.safeParse(req[source]);

      if (!result.success) {
        const errors = formatZodErrors(result.error);
        return next(new ValidationError(errors));
      }

      // Replace with parsed + coerced values
      req[source] = result.data;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Validates multiple sources at once (body + query + params).
 *
 * Usage:
 *   router.put(
 *     '/:id',
 *     validateMultiple({ params: idParamSchema, body: updateRecordSchema }),
 *     controller.update
 *   )
 */
export const validateMultiple = (schemas: {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const allErrors: Array<{ field?: string; message: string }> = [];

    for (const [source, schema] of Object.entries(schemas)) {
      if (!schema) continue;

      const result = schema.safeParse(req[source as keyof typeof schemas]);
      if (!result.success) {
        allErrors.push(...formatZodErrors(result.error));
      } else {
        (req as any)[source] = result.data;
      }
    }

    if (allErrors.length > 0) {
      return next(new ValidationError(allErrors));
    }

    next();
  };
};

// ─── Helpers ─────────────────────────────────────

function formatZodErrors(error: ZodError): Array<{ field: string; message: string }> {
  return error.issues.map((err) => ({
    field: err.path.join('.'),
    message: err.message,
  }));
}
