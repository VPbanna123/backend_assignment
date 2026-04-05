import { Request } from 'express';
import { RoleName } from '@prisma/client';

// ──────────────────────────────────────────────────
// Global Type Definitions
// ──────────────────────────────────────────────────

/**
 * Authenticated user payload attached to request by auth middleware.
 */
export interface AuthUser {
  id: string;
  email: string;
  roles: RoleName[];
  permissions: Array<{ resource: string; action: string }>;
}

/**
 * Extended Express Request with authenticated user.
 */
export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}

/**
 * Standard sorting options.
 */
export interface SortOptions {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * Type guard to check if a request is authenticated.
 */
export function isAuthenticated(req: Request): req is AuthenticatedRequest {
  return 'user' in req && req.user !== undefined;
}

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
