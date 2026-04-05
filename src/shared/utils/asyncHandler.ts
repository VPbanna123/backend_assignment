import { Request, Response, NextFunction, RequestHandler } from 'express';

// ──────────────────────────────────────────────────
// Async Handler — Wraps async controllers to
// automatically forward errors to Express error handler
// ──────────────────────────────────────────────────

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

export const asyncHandler = (fn: AsyncRequestHandler): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
