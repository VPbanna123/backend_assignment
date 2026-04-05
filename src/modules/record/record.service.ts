import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { NotFoundError, BadRequestError, ConflictError } from '../../shared/errors/AppError';
import {
  CreateRecordInput,
  UpdateRecordInput,
  ListRecordsQuery,
  CreateCategoryInput,
} from './record.validation';
import { RecordListItem, RecordDetail, CategoryItem } from './record.types';
import { PaginationMeta } from '../../shared/responses/ApiResponse';
import { decimalToNumber } from '../../shared/utils/helpers';

// ──────────────────────────────────────────────────
// Financial Record Service
// ──────────────────────────────────────────────────

export class RecordService {
  // ─── List Records (Paginated + Filtered) ───────

  async listRecords(
    query: ListRecordsQuery,
  ): Promise<{ records: RecordListItem[]; meta: PaginationMeta }> {
    const {
      page,
      limit,
      type,
      categoryId,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      search,
      sortBy,
      sortOrder,
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.FinancialRecordWhereInput = {
      deletedAt: null,
      ...(type && { type }),
      ...(categoryId && { categoryId }),
      ...(startDate || endDate
        ? {
            date: {
              ...(startDate && { gte: new Date(startDate) }),
              ...(endDate && { lte: new Date(endDate) }),
            },
          }
        : {}),
      ...(minAmount || maxAmount
        ? {
            amount: {
              ...(minAmount && { gte: new Prisma.Decimal(minAmount) }),
              ...(maxAmount && { lte: new Prisma.Decimal(maxAmount) }),
            },
          }
        : {}),
      ...(search && {
        notes: { contains: search, mode: 'insensitive' as const },
      }),
    };

    const [records, total] = await Promise.all([
      prisma.financialRecord.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          user: { select: { id: true, firstName: true, lastName: true } },
        },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      prisma.financialRecord.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      records: records.map((r) => ({
        id: r.id,
        amount: decimalToNumber(r.amount),
        type: r.type,
        category: r.category,
        date: r.date.toISOString().split('T')[0],
        notes: r.notes,
        createdBy: {
          id: r.user.id,
          firstName: r.user.firstName,
          lastName: r.user.lastName,
        },
        createdAt: r.createdAt,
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

  // ─── Get Record By ID ─────────────────────────

  async getRecordById(id: string): Promise<RecordDetail> {
    const record = await prisma.financialRecord.findUnique({
      where: { id, deletedAt: null },
      include: {
        category: { select: { id: true, name: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (!record) {
      throw new NotFoundError('Financial record');
    }

    return {
      id: record.id,
      amount: decimalToNumber(record.amount),
      type: record.type,
      category: record.category,
      date: record.date.toISOString().split('T')[0],
      notes: record.notes,
      createdBy: {
        id: record.user.id,
        firstName: record.user.firstName,
        lastName: record.user.lastName,
      },
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  // ─── Create Record ────────────────────────────

  async createRecord(input: CreateRecordInput, userId: string): Promise<RecordDetail> {
    // Validate category exists and matches type
    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
    });

    if (!category) {
      throw new NotFoundError('Category');
    }

    if (category.type !== 'BOTH' && category.type !== input.type) {
      throw new BadRequestError(
        `Category '${category.name}' cannot be used for ${input.type} records`,
      );
    }

    // Use transaction for ACID compliance
    const record = await prisma.$transaction(
      async (tx) => {
        const newRecord = await tx.financialRecord.create({
          data: {
            userId,
            amount: new Prisma.Decimal(input.amount),
            type: input.type,
            categoryId: input.categoryId,
            date: new Date(input.date),
            notes: input.notes,
          },
          include: {
            category: { select: { id: true, name: true } },
            user: { select: { id: true, firstName: true, lastName: true } },
          },
        });

        // Audit log
        await tx.auditLog.create({
          data: {
            userId,
            action: 'CREATE',
            resource: 'financial_record',
            resourceId: newRecord.id,
            details: {
              amount: input.amount,
              type: input.type,
              category: category.name,
            },
          },
        });

        return newRecord;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    logger.info(`Record created: ${record.id} by user ${userId}`);

    return {
      id: record.id,
      amount: decimalToNumber(record.amount),
      type: record.type,
      category: record.category,
      date: record.date.toISOString().split('T')[0],
      notes: record.notes,
      createdBy: {
        id: record.user.id,
        firstName: record.user.firstName,
        lastName: record.user.lastName,
      },
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  // ─── Update Record ────────────────────────────

  async updateRecord(
    id: string,
    input: UpdateRecordInput,
    userId: string,
  ): Promise<RecordDetail> {
    const existing = await prisma.financialRecord.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new NotFoundError('Financial record');
    }

    // Validate new category if provided
    if (input.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: input.categoryId },
      });

      if (!category) {
        throw new NotFoundError('Category');
      }

      const recordType = input.type || existing.type;
      if (category.type !== 'BOTH' && category.type !== recordType) {
        throw new BadRequestError(
          `Category '${category.name}' cannot be used for ${recordType} records`,
        );
      }
    }

    const record = await prisma.$transaction(
      async (tx) => {
        const updated = await tx.financialRecord.update({
          where: { id },
          data: {
            ...(input.amount !== undefined && {
              amount: new Prisma.Decimal(input.amount),
            }),
            ...(input.type && { type: input.type }),
            ...(input.categoryId && { categoryId: input.categoryId }),
            ...(input.date && { date: new Date(input.date) }),
            ...(input.notes !== undefined && { notes: input.notes }),
          },
          include: {
            category: { select: { id: true, name: true } },
            user: { select: { id: true, firstName: true, lastName: true } },
          },
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'UPDATE',
            resource: 'financial_record',
            resourceId: id,
            details: input,
          },
        });

        return updated;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    return {
      id: record.id,
      amount: decimalToNumber(record.amount),
      type: record.type,
      category: record.category,
      date: record.date.toISOString().split('T')[0],
      notes: record.notes,
      createdBy: {
        id: record.user.id,
        firstName: record.user.firstName,
        lastName: record.user.lastName,
      },
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  // ─── Delete Record (Soft) ─────────────────────

  async deleteRecord(id: string, userId: string): Promise<void> {
    const record = await prisma.financialRecord.findUnique({
      where: { id, deletedAt: null },
    });

    if (!record) {
      throw new NotFoundError('Financial record');
    }

    await prisma.$transaction(async (tx) => {
      await tx.financialRecord.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'DELETE',
          resource: 'financial_record',
          resourceId: id,
          details: {
            amount: decimalToNumber(record.amount),
            type: record.type,
          },
        },
      });
    });

    logger.info(`Record soft-deleted: ${id} by user ${userId}`);
  }

  // ─── Category Operations ──────────────────────

  async listCategories(): Promise<CategoryItem[]> {
    const categories = await prisma.category.findMany({
      include: {
        _count: { select: { records: true } },
      },
      orderBy: { name: 'asc' },
    });

    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      description: c.description,
      _count: c._count,
    }));
  }

  async createCategory(
    input: CreateCategoryInput,
    userId: string,
  ): Promise<CategoryItem> {
    const existing = await prisma.category.findUnique({
      where: { name: input.name },
    });

    if (existing) {
      throw new ConflictError(`Category '${input.name}' already exists`);
    }

    const category = await prisma.$transaction(async (tx) => {
      const newCat = await tx.category.create({
        data: input,
        include: { _count: { select: { records: true } } },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'CREATE',
          resource: 'category',
          resourceId: newCat.id,
          details: { name: input.name },
        },
      });

      return newCat;
    });

    return {
      id: category.id,
      name: category.name,
      type: category.type,
      description: category.description,
      _count: category._count,
    };
  }
}

export const recordService = new RecordService();
