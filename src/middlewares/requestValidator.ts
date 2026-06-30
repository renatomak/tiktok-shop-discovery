import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Factory that returns an Express middleware validating `req.query`
 * against the supplied Zod schema.
 *
 * On failure it immediately responds with 400 and a field-level error map.
 * On success it replaces `req.query` with the coerced/transformed values
 * and calls `next()`.
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Replace raw query with parsed/coerced version
      (req as Request & { parsedQuery: T }).parsedQuery = schema.parse(
        req.query,
      );
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: err.flatten().fieldErrors,
        });
        return;
      }
      next(err);
    }
  };
}
