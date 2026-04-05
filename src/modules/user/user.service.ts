import bcrypt from 'bcryptjs';
import { Prisma, RoleName } from '@prisma/client';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import {
  ConflictError,
  NotFoundError,
  BadRequestError,
} from '../../shared/errors/AppError';
import {
  CreateUserInput,
  UpdateUserInput,
  UpdateUserStatusInput,
  UpdateUserRoleInput,
  ListUsersQuery,
} from './user.validation';
import { UserDetail, UserListItem } from './user.types';
import { PaginationMeta } from '../../shared/responses/ApiResponse';
import { maskEmail } from '../../shared/utils/helpers';

// ──────────────────────────────────────────────────
// User Service — Admin-only Operations
// ──────────────────────────────────────────────────

const SALT_ROUNDS = 12;

// Common select for user list views (exclude password)
const userListSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  roles: {
    include: { role: true },
  },
} satisfies Prisma.UserSelect;

export class UserService {
  // ─── List Users (Paginated + Filterable) ───────

  async listUsers(
    query: ListUsersQuery,
  ): Promise<{ users: UserListItem[]; meta: PaginationMeta }> {
    const { page, limit, search, status, role, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(status && { status }),
      ...(role && {
        roles: { some: { role: { name: role as RoleName } } },
      }),
      ...(search && {
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userListSelect,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      prisma.user.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        status: u.status,
        roles: u.roles.map((ur) => ur.role.name),
        createdAt: u.createdAt,
      })),
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  // ─── Get User By ID ───────────────────────────

  async getUserById(id: string): Promise<UserDetail> {
    const user = await prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        ...userListSelect,
        _count: { select: { financialRecords: true } },
      },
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
      updatedAt: user.updatedAt,
      _count: user._count,
    };
  }

  // ─── Create User (Admin) ──────────────────────

  async createUser(input: CreateUserInput, adminId: string): Promise<UserListItem> {
    const { email, password, firstName, lastName, role } = input;

    // Check existing
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const roleRecord = await prisma.role.findUnique({
      where: { name: role as RoleName },
    });

    if (!roleRecord) {
      throw new BadRequestError(`Role '${role}' does not exist`);
    }

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          roles: {
            create: { roleId: roleRecord.id },
          },
        },
        include: { roles: { include: { role: true } } },
      });

      // Audit
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'CREATE',
          resource: 'user',
          resourceId: newUser.id,
          details: { email: maskEmail(email), role },
        },
      });

      return newUser;
    });

    logger.info(`Admin ${adminId} created user ${user.id}`);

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

  // ─── Update User ──────────────────────────────

  async updateUser(id: string, input: UpdateUserInput, adminId: string): Promise<UserListItem> {
    const existing = await prisma.user.findUnique({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new NotFoundError('User');
    }

    // Check email uniqueness if changing
    if (input.email && input.email !== existing.email) {
      const emailTaken = await prisma.user.findUnique({ where: { email: input.email } });
      if (emailTaken) {
        throw new ConflictError('Email is already taken');
      }
    }

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: input,
        include: { roles: { include: { role: true } } },
      });

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'UPDATE',
          resource: 'user',
          resourceId: id,
          details: input,
        },
      });

      return updated;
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

  // ─── Update Status ────────────────────────────

  async updateStatus(
    id: string,
    input: UpdateUserStatusInput,
    adminId: string,
  ): Promise<UserListItem> {
    const user = await prisma.user.findUnique({ where: { id, deletedAt: null } });
    if (!user) {
      throw new NotFoundError('User');
    }

    // Prevent admin from deactivating themselves
    if (id === adminId && input.status !== 'ACTIVE') {
      throw new BadRequestError('You cannot deactivate your own account');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.user.update({
        where: { id },
        data: { status: input.status },
        include: { roles: { include: { role: true } } },
      });

      // If deactivating, revoke all refresh tokens
      if (input.status !== 'ACTIVE') {
        await tx.refreshToken.updateMany({
          where: { userId: id, isRevoked: false },
          data: { isRevoked: true },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'UPDATE_STATUS',
          resource: 'user',
          resourceId: id,
          details: { status: input.status },
        },
      });

      return result;
    });

    return {
      id: updated.id,
      email: updated.email,
      firstName: updated.firstName,
      lastName: updated.lastName,
      status: updated.status,
      roles: updated.roles.map((ur) => ur.role.name),
      createdAt: updated.createdAt,
    };
  }

  // ─── Update Role ──────────────────────────────

  async updateRole(
    id: string,
    input: UpdateUserRoleInput,
    adminId: string,
  ): Promise<UserListItem> {
    const user = await prisma.user.findUnique({
      where: { id, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    // Prevent admin from demoting themselves
    if (id === adminId && input.role !== 'ADMIN') {
      throw new BadRequestError('You cannot change your own role');
    }

    const newRole = await prisma.role.findUnique({
      where: { name: input.role as RoleName },
    });

    if (!newRole) {
      throw new BadRequestError(`Role '${input.role}' does not exist`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Remove all existing roles
      await tx.userRole.deleteMany({ where: { userId: id } });

      // Assign new role
      await tx.userRole.create({
        data: { userId: id, roleId: newRole.id },
      });

      // Revoke tokens to force re-auth with new permissions
      await tx.refreshToken.updateMany({
        where: { userId: id, isRevoked: false },
        data: { isRevoked: true },
      });

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'UPDATE_ROLE',
          resource: 'user',
          resourceId: id,
          details: { newRole: input.role },
        },
      });

      return tx.user.findUnique({
        where: { id },
        include: { roles: { include: { role: true } } },
      });
    });

    if (!updated) throw new NotFoundError('User');

    return {
      id: updated.id,
      email: updated.email,
      firstName: updated.firstName,
      lastName: updated.lastName,
      status: updated.status,
      roles: updated.roles.map((ur) => ur.role.name),
      createdAt: updated.createdAt,
    };
  }

  // ─── Soft Delete User ─────────────────────────

  async deleteUser(id: string, adminId: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id, deletedAt: null } });
    if (!user) {
      throw new NotFoundError('User');
    }

    if (id === adminId) {
      throw new BadRequestError('You cannot delete your own account');
    }

    await prisma.$transaction(async (tx) => {
      // Soft delete
      await tx.user.update({
        where: { id },
        data: { deletedAt: new Date(), status: 'INACTIVE' },
      });

      // Revoke all tokens
      await tx.refreshToken.updateMany({
        where: { userId: id },
        data: { isRevoked: true },
      });

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'DELETE',
          resource: 'user',
          resourceId: id,
          details: { email: maskEmail(user.email) },
        },
      });
    });

    logger.info(`Admin ${adminId} soft-deleted user ${id}`);
  }
}

export const userService = new UserService();
