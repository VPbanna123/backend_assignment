import { z } from 'zod';

// ──────────────────────────────────────────────────
// Financial Record Validation Schemas
// ──────────────────────────────────────────────────

export const createRecordSchema = z.object({
  amount: z
    .number()
    .positive('Amount must be a positive number')
    .max(9999999999.99, 'Amount exceeds maximum allowed value'),
  type: z.enum(['INCOME', 'EXPENSE']),
  categoryId: z.string().uuid('Invalid category ID'),
  date: z
    .string()
    .min(1, 'Date is required')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine((d) => !isNaN(new Date(d).getTime()), 'Invalid date'),
  notes: z.string().max(1000, 'Notes must be at most 1000 characters').optional(),
});

export const updateRecordSchema = z.object({
  amount: z
    .number()
    .positive('Amount must be a positive number')
    .max(9999999999.99, 'Amount exceeds maximum')
    .optional(),
  type: z.enum(['INCOME', 'EXPENSE']).optional(),
  categoryId: z.string().uuid('Invalid category ID').optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine((d) => !isNaN(new Date(d).getTime()), 'Invalid date')
    .optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const recordIdParamSchema = z.object({
  id: z.string().uuid('Invalid record ID format'),
});

export const listRecordsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  type: z.enum(['INCOME', 'EXPENSE']).optional(),
  categoryId: z.string().uuid().optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD')
    .optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD').optional(),
  minAmount: z.coerce.number().positive().optional(),
  maxAmount: z.coerce.number().positive().optional(),
  search: z.string().optional(),
  sortBy: z
    .enum(['date', 'amount', 'createdAt', 'type'])
    .optional()
    .default('date'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

// ─── Category Schemas ────────────────────────────

export const createCategorySchema = z.object({
  name: z
    .string()
    .min(1, 'Category name is required')
    .max(100, 'Category name must be at most 100 characters')
    .trim(),
  type: z.enum(['INCOME', 'EXPENSE', 'BOTH']).optional().default('BOTH'),
  description: z.string().max(255).optional(),
});

// ─── Type Exports ────────────────────────────────

export type CreateRecordInput = z.infer<typeof createRecordSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordSchema>;
export type ListRecordsQuery = z.infer<typeof listRecordsQuerySchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
