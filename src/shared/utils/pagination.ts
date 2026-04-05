import { Request } from 'express';
import { PaginationMeta } from '../responses/ApiResponse';

// ──────────────────────────────────────────────────
// Pagination Helper
// ──────────────────────────────────────────────────

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Extracts and validates pagination parameters from the request query.
 * Defaults: page = 1, limit = 10, max limit = 100
 */
export function getPaginationParams(req: Request): PaginationParams {
  const rawPage = parseInt(req.query.page as string, 10);
  const rawLimit = parseInt(req.query.limit as string, 10);

  const page = Math.max(1, Number.isNaN(rawPage) ? 1 : rawPage);
  const limit = Math.min(100, Math.max(1, Number.isNaN(rawLimit) ? 10 : rawLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

/**
 * Creates pagination metadata from total count and current pagination params.
 */
export function createPaginationMeta(
  total: number,
  params: PaginationParams,
): PaginationMeta {
  const totalPages = Math.ceil(total / params.limit);
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages,
    hasNextPage: params.page < totalPages,
    hasPrevPage: params.page > 1,
  };
}
