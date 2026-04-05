import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { UnauthorizedError } from '../shared/errors/AppError';
import { AuthUser } from '../shared/types';
import { RoleName } from '@prisma/client';

// ──────────────────────────────────────────────────
// JWT Authentication Middleware
// ──────────────────────────────────────────────────

interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Verifies JWT access token and attaches the full user (with roles + permissions)
 * to req.user. Rejects inactive/deleted users.
 */
export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Access token is required');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new UnauthorizedError('Access token is required');
    }

    // 2. Verify token
    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError('Access token has expired');
      }
      if (err instanceof jwt.JsonWebTokenError) {
        throw new UnauthorizedError('Invalid access token');
      }
      throw new UnauthorizedError('Token verification failed');
    }

    // 3. Fetch user with roles and permissions
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId, deletedAt: null },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError('User not found or has been removed');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedError('Account is not active — contact an administrator');
    }

    // 4. Build auth user payload
    const roles: RoleName[] = user.roles.map((ur) => ur.role.name);

    const permissions: Array<{ resource: string; action: string }> = [];
    for (const ur of user.roles) {
      for (const rp of ur.role.permissions) {
        permissions.push({
          resource: rp.permission.resource,
          action: rp.permission.action,
        });
      }
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      roles,
      permissions,
    };

    // 5. Attach to request
    req.user = authUser;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional authentication — attaches user if token is present, but doesn't block.
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token) return next();

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId, deletedAt: null, status: 'ACTIVE' },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (user) {
      req.user = {
        id: user.id,
        email: user.email,
        roles: user.roles.map((ur) => ur.role.name),
        permissions: user.roles.flatMap((ur) =>
          ur.role.permissions.map((rp) => ({
            resource: rp.permission.resource,
            action: rp.permission.action,
          })),
        ),
      };
    }

    next();
  } catch {
    // Token invalid — proceed without auth
    next();
  }
};
