import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/errors/AppError';
import {
  RegisterInput,
  LoginInput,
  ChangePasswordInput,
  UpdateProfileInput,
} from './auth.validation';
import { AuthResponse, TokenPair, UserProfile } from './auth.types';
import { maskEmail } from '../../shared/utils/helpers';

// ──────────────────────────────────────────────────
// Auth Service
// ──────────────────────────────────────────────────

const SALT_ROUNDS = 12;

export class AuthService {
  // ─── Register ──────────────────────────────────

  async register(input: RegisterInput): Promise<AuthResponse> {
    const { email, password, firstName, lastName } = input;

    // Check if user exists (including soft-deleted)
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictError('A user with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Get default VIEWER role
    const viewerRole = await prisma.role.findUnique({ where: { name: 'VIEWER' } });
    if (!viewerRole) {
      throw new Error('Default VIEWER role not found — ensure database is seeded');
    }

    // Create user with role in a transaction
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          roles: {
            create: { roleId: viewerRole.id },
          },
        },
        include: {
          roles: { include: { role: true } },
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId: newUser.id,
          action: 'CREATE',
          resource: 'user',
          resourceId: newUser.id,
          details: { email: maskEmail(email) },
        },
      });

      return newUser;
    });

    // Generate tokens
    const tokens = await this.generateTokenPair(user.id, user.email);

    logger.info(`User registered: ${maskEmail(email)}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: user.roles.map((ur) => ur.role.name),
      },
      tokens,
    };
  }

  // ─── Login ─────────────────────────────────────

  async login(input: LoginInput): Promise<AuthResponse> {
    const { email, password } = input;

    // Find user with roles
    const user = await prisma.user.findUnique({
      where: { email, deletedAt: null },
      include: {
        roles: { include: { role: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedError('Account is not active — contact an administrator');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const tokens = await this.generateTokenPair(user.id, user.email);

    logger.info(`User logged in: ${maskEmail(email)}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: user.roles.map((ur) => ur.role.name),
      },
      tokens,
    };
  }

  // ─── Refresh Token ─────────────────────────────

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // Find the token in DB
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    if (storedToken.isRevoked) {
      // Potential token reuse attack — revoke all tokens for this user
      await prisma.refreshToken.updateMany({
        where: { userId: storedToken.userId },
        data: { isRevoked: true },
      });
      logger.warn(`Refresh token reuse detected for user: ${storedToken.userId}`);
      throw new UnauthorizedError('Token has been revoked — please login again');
    }

    if (new Date() > storedToken.expiresAt) {
      throw new UnauthorizedError('Refresh token has expired — please login again');
    }

    if (storedToken.user.status !== 'ACTIVE' || storedToken.user.deletedAt) {
      throw new UnauthorizedError('Account is not active');
    }

    // Rotate: revoke old and issue new
    const tokens = await prisma.$transaction(async (tx) => {
      await tx.refreshToken.update({
        where: { id: storedToken.id },
        data: { isRevoked: true },
      });

      return this.generateTokenPair(storedToken.userId, storedToken.user.email, tx);
    });

    return tokens;
  }

  // ─── Logout ────────────────────────────────────

  async logout(refreshToken: string, userId: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { token: refreshToken, userId },
      data: { isRevoked: true },
    });

    logger.info(`User logged out: ${userId}`);
  }

  // ─── Get Profile ──────────────────────────────

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      roles: user.roles.map((ur) => ur.role.name),
      createdAt: user.createdAt,
    };
  }

  // ─── Update Profile ────────────────────────────

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    const user = await prisma.user.update({
      where: { id: userId, deletedAt: null },
      data: input,
      include: { roles: { include: { role: true } } },
    });

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      roles: user.roles.map((ur) => ur.role.name),
      createdAt: user.createdAt,
    };
  }

  // ─── Change Password ──────────────────────────

  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    const isValid = await bcrypt.compare(input.currentPassword, user.password);
    if (!isValid) {
      throw new BadRequestError('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(input.newPassword, SALT_ROUNDS);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });

      // Revoke all refresh tokens (force re-login on all devices)
      await tx.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId,
          action: 'UPDATE',
          resource: 'password',
          resourceId: userId,
        },
      });
    });

    logger.info(`Password changed for user: ${userId}`);
  }

  // ─── Token Helpers ─────────────────────────────

  private async generateTokenPair(
    userId: string,
    email: string,
    tx?: any,
  ): Promise<TokenPair> {
    const accessToken = jwt.sign(
      { userId, email },
      env.JWT_ACCESS_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRY as any },
    );

    const refreshTokenValue = randomUUID();

    // Parse expiry for DB
    const expiresAt = this.parseExpiry(env.JWT_REFRESH_EXPIRY);

    const client = tx || prisma;
    await client.refreshToken.create({
      data: {
        userId,
        token: refreshTokenValue,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      expiresIn: env.JWT_ACCESS_EXPIRY,
    };
  }

  private parseExpiry(expiry: string): Date {
    const now = new Date();
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) {
      // Default 7 days
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    }

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's': return new Date(now.getTime() + value * 1000);
      case 'm': return new Date(now.getTime() + value * 60 * 1000);
      case 'h': return new Date(now.getTime() + value * 60 * 60 * 1000);
      case 'd': return new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
      default: return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
  }
}

export const authService = new AuthService();
