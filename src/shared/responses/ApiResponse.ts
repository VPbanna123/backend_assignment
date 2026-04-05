import { Response } from 'express';

// ──────────────────────────────────────────────────
// Standardized API Response Class
// ──────────────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export class ApiResponse {
  // ─── Success Response ────────────────────────────

  static success<T>(
    res: Response,
    data: T,
    message: string = 'Success',
    statusCode: number = 200,
  ): Response {
    return res.status(statusCode).json({
      success: true,
      statusCode,
      message,
      data,
    });
  }

  // ─── Created Response ────────────────────────────

  static created<T>(res: Response, data: T, message: string = 'Resource created successfully'): Response {
    return res.status(201).json({
      success: true,
      statusCode: 201,
      message,
      data,
    });
  }

  // ─── Paginated Response ──────────────────────────

  static paginated<T>(
    res: Response,
    data: T[],
    meta: PaginationMeta,
    message: string = 'Success',
  ): Response {
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message,
      data,
      meta,
    });
  }

  // ─── No Content Response ─────────────────────────

  static noContent(res: Response): Response {
    return res.status(204).send();
  }

  // ─── Error Response ──────────────────────────────

  static error(
    res: Response,
    message: string = 'An error occurred',
    statusCode: number = 500,
    errors?: Array<{ field?: string; message: string }>,
    stack?: string,
  ): Response {
    const response: Record<string, unknown> = {
      success: false,
      statusCode,
      message,
    };

    if (errors && errors.length > 0) {
      response.errors = errors;
    }

    if (stack && process.env.NODE_ENV === 'development') {
      response.stack = stack;
    }

    return res.status(statusCode).json(response);
  }
}
