import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../shared/errors/AppError';
import { ApiResponse } from '../shared/responses/ApiResponse';
import { logger } from '../config/logger';
import { env } from '../config/env';

// ──────────────────────────────────────────────────
// Global Error Handler Middleware
// ──────────────────────────────────────────────────

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  // ─── Known Operational Errors ───────────────────

  if (err instanceof AppError) {
    logger.warn(`[${req.method}] ${req.originalUrl} — ${err.statusCode}: ${err.message}`, {
      statusCode: err.statusCode,
      ip: req.ip,
    });

    ApiResponse.error(
      res,
      err.message,
      err.statusCode,
      err.errors,
      env.NODE_ENV === 'development' ? err.stack : undefined,
    );
    return;
  }

  // ─── Prisma Errors ─────────────────────────────

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaError = handlePrismaError(err);
    logger.warn(`Prisma error [${err.code}]: ${prismaError.message}`, {
      code: err.code,
      meta: err.meta,
    });

    ApiResponse.error(res, prismaError.message, prismaError.statusCode);
    return;
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    logger.warn('Prisma validation error', { message: err.message });
    ApiResponse.error(res, 'Invalid data provided', 400);
    return;
  }

  // ─── JSON Parse Errors ──────────────────────────

  if (err instanceof SyntaxError && 'body' in err) {
    ApiResponse.error(res, 'Invalid JSON in request body', 400);
    return;
  }

  // ─── Unknown / Unexpected Errors ────────────────

  logger.error('Unhandled error:', {
    error: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
  });

  ApiResponse.error(
    res,
    env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    500,
    undefined,
    env.NODE_ENV === 'development' ? err.stack : undefined,
  );
};

// ─── Prisma Error Mapping ────────────────────────

function handlePrismaError(
  error: Prisma.PrismaClientKnownRequestError,
): { message: string; statusCode: number } {
  switch (error.code) {
    case 'P2002': {
      const target = (error.meta?.target as string[])?.join(', ') || 'field';
      return {
        message: `A record with this ${target} already exists`,
        statusCode: 409,
      };
    }
    case 'P2003':
      return {
        message: 'Referenced record does not exist',
        statusCode: 400,
      };
    case 'P2025':
      return {
        message: 'Record not found',
        statusCode: 404,
      };
    case 'P2014':
      return {
        message: 'Invalid ID — the provided ID is malformed',
        statusCode: 400,
      };
    default:
      return {
        message: 'A database error occurred',
        statusCode: 500,
      };
  }
}

// ─── 404 Handler ─────────────────────────────────

export const notFoundHandler = (req: Request, res: Response): void => {
  ApiResponse.error(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
};
