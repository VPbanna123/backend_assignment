import {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
  TooManyRequestsError,
  InternalServerError,
} from '../../src/shared/errors/AppError';

// ──────────────────────────────────────────────────
// AppError Unit Tests
// ──────────────────────────────────────────────────

describe('AppError', () => {
  it('should create a base AppError with default values', () => {
    const error = new AppError('Something went wrong');
    expect(error.message).toBe('Something went wrong');
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(true);
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.stack).toBeDefined();
  });

  it('should create an AppError with custom status code', () => {
    const error = new AppError('Custom error', 418);
    expect(error.statusCode).toBe(418);
  });

  it('should create an AppError with errors array', () => {
    const errors = [{ field: 'email', message: 'Invalid email' }];
    const error = new AppError('Validation', 400, true, errors);
    expect(error.errors).toEqual(errors);
  });
});

describe('BadRequestError', () => {
  it('should create a 400 error', () => {
    const error = new BadRequestError();
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Bad request');
    expect(error.isOperational).toBe(true);
  });

  it('should accept custom message and errors', () => {
    const errors = [{ field: 'name', message: 'Name is required' }];
    const error = new BadRequestError('Invalid input', errors);
    expect(error.message).toBe('Invalid input');
    expect(error.errors).toEqual(errors);
  });
});

describe('UnauthorizedError', () => {
  it('should create a 401 error', () => {
    const error = new UnauthorizedError();
    expect(error.statusCode).toBe(401);
    expect(error.message).toBe('Unauthorized — please log in');
  });
});

describe('ForbiddenError', () => {
  it('should create a 403 error', () => {
    const error = new ForbiddenError();
    expect(error.statusCode).toBe(403);
    expect(error.message).toBe('Forbidden — insufficient permissions');
  });
});

describe('NotFoundError', () => {
  it('should create a 404 error with resource name', () => {
    const error = new NotFoundError('User');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('User not found');
  });

  it('should use default resource name', () => {
    const error = new NotFoundError();
    expect(error.message).toBe('Resource not found');
  });
});

describe('ConflictError', () => {
  it('should create a 409 error', () => {
    const error = new ConflictError('Email already exists');
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe('Email already exists');
  });
});

describe('ValidationError', () => {
  it('should create a 422 error with field errors', () => {
    const errors = [
      { field: 'email', message: 'Invalid email' },
      { field: 'password', message: 'Too short' },
    ];
    const error = new ValidationError(errors);
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe('Validation failed');
    expect(error.errors).toHaveLength(2);
  });
});

describe('TooManyRequestsError', () => {
  it('should create a 429 error', () => {
    const error = new TooManyRequestsError();
    expect(error.statusCode).toBe(429);
  });
});

describe('InternalServerError', () => {
  it('should create a 500 non-operational error', () => {
    const error = new InternalServerError();
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(false);
  });
});
