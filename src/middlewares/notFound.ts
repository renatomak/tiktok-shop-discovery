import { Request, Response, NextFunction } from 'express';

/**
 * 404 catch-all handler.
 *
 * Must be registered after all other routes so it only fires for truly
 * unmatched paths.
 */
export function notFound(req: Request, res: Response, _next: NextFunction): void {
  res.status(404).json({
    success: false,
    error: `Cannot ${req.method} ${req.originalUrl}`,
  });
}
