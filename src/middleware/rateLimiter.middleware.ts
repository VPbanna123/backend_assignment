import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { TooManyRequestsError } from '../shared/errors/AppError';

// ──────────────────────────────────────────────────
// Rate Limiting Middleware
// ──────────────────────────────────────────────────

/**
 * Global rate limiter — applies to all routes.
 */
export const globalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new TooManyRequestsError());
  },
  message: 'Too many requests from this IP, please try again later.',
});

/**
 * Strict rate limiter for auth endpoints (login, register).
 * 10 requests per 15 minutes.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new TooManyRequestsError('Too many auth attempts — please try again after 15 minutes'));
  },
});

/**
 * Moderate rate limiter for write operations (create, update, delete).
 * 30 requests per 15 minutes.
 */
export const writeRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new TooManyRequestsError('Too many write requests — please slow down'));
  },
});
