import { Request, Response, NextFunction } from 'express';
import { RoleName } from '@prisma/client';
import { ForbiddenError, UnauthorizedError } from '../shared/errors/AppError';

// ──────────────────────────────────────────────────
// Role-Based Access Control (RBAC) Middleware
// ──────────────────────────────────────────────────

/**
 * Checks if the authenticated user has at least one of the required roles.
 *
 * Usage:
 *   router.post('/', authenticate, authorizeRoles('ADMIN'), controller.create)
 */
export const authorizeRoles = (...allowedRoles: RoleName[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));

    if (!hasRole) {
      return next(
        new ForbiddenError(
          `Access denied — requires one of: ${allowedRoles.join(', ')}`,
        ),
      );
    }

    next();
  };
};

/**
 * Checks if the authenticated user has a specific permission (resource + action).
 *
 * Usage:
 *   router.post('/', authenticate, authorizePermission('record', 'create'), controller.create)
 */
export const authorizePermission = (resource: string, action: string) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const hasPermission = req.user.permissions.some(
      (p) => p.resource === resource && (p.action === action || p.action === 'manage'),
    );

    if (!hasPermission) {
      return next(
        new ForbiddenError(
          `Access denied — requires permission: ${resource}:${action}`,
        ),
      );
    }

    next();
  };
};

/**
 * Checks if the user is accessing their own resource or is an admin.
 *
 * Usage:
 *   router.get('/:id', authenticate, authorizeOwnerOrAdmin('id'), controller.get)
 */
export const authorizeOwnerOrAdmin = (paramName: string = 'id') => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const resourceId = req.params[paramName];
    const isOwner = req.user.id === resourceId;
    const isAdmin = req.user.roles.includes('ADMIN');

    if (!isOwner && !isAdmin) {
      return next(new ForbiddenError('Access denied — you can only access your own resource'));
    }

    next();
  };
};
