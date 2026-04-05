// ──────────────────────────────────────────────────
// Custom Error Class Hierarchy
// ──────────────────────────────────────────────────

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: Array<{ field?: string; message: string }>;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    errors?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;

    // Maintain proper stack trace
    Error.captureStackTrace(this, this.constructor);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// ─── 400 Bad Request ─────────────────────────────

export class BadRequestError extends AppError {
  constructor(
    message: string = 'Bad request',
    errors?: Array<{ field?: string; message: string }>,
  ) {
    super(message, 400, true, errors);
  }
}

// ─── 401 Unauthorized ────────────────────────────

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized — please log in') {
    super(message, 401);
  }
}

// ─── 403 Forbidden ───────────────────────────────

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden — insufficient permissions') {
    super(message, 403);
  }
}

// ─── 404 Not Found ───────────────────────────────

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404);
  }
}

// ─── 409 Conflict ────────────────────────────────

export class ConflictError extends AppError {
  constructor(message: string = 'Resource already exists') {
    super(message, 409);
  }
}

// ─── 422 Unprocessable Entity ────────────────────

export class ValidationError extends AppError {
  constructor(errors: Array<{ field?: string; message: string }>) {
    super('Validation failed', 422, true, errors);
  }
}

// ─── 429 Too Many Requests ───────────────────────

export class TooManyRequestsError extends AppError {
  constructor(message: string = 'Too many requests — please try again later') {
    super(message, 429);
  }
}

// ─── 500 Internal Server Error ───────────────────

export class InternalServerError extends AppError {
  constructor(message: string = 'Internal server error') {
    super(message, 500, false);
  }
}
