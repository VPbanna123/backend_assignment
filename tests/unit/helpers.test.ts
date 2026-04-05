import { getPaginationParams, createPaginationMeta } from '../../src/shared/utils/pagination';
import {
  decimalToNumber,
  toNumberOrUndefined,
  stripUndefined,
  buildDateFilter,
  maskEmail,
} from '../../src/shared/utils/helpers';
import { Decimal } from '@prisma/client/runtime/library';

// ──────────────────────────────────────────────────
// Pagination Helper Tests
// ──────────────────────────────────────────────────

describe('Pagination', () => {
  describe('getPaginationParams', () => {
    it('should return defaults when no query params', () => {
      const req = { query: {} } as any;
      const result = getPaginationParams(req);
      expect(result).toEqual({ page: 1, limit: 10, skip: 0 });
    });

    it('should parse page and limit from query', () => {
      const req = { query: { page: '3', limit: '20' } } as any;
      const result = getPaginationParams(req);
      expect(result).toEqual({ page: 3, limit: 20, skip: 40 });
    });

    it('should enforce minimum page of 1', () => {
      const req = { query: { page: '-5' } } as any;
      const result = getPaginationParams(req);
      expect(result.page).toBe(1);
    });

    it('should cap limit at 100', () => {
      const req = { query: { limit: '999' } } as any;
      const result = getPaginationParams(req);
      expect(result.limit).toBe(100);
    });

    it('should enforce minimum limit of 1', () => {
      const req = { query: { limit: '0' } } as any;
      const result = getPaginationParams(req);
      expect(result.limit).toBe(1);
    });
  });

  describe('createPaginationMeta', () => {
    it('should create correct metadata', () => {
      const meta = createPaginationMeta(100, { page: 2, limit: 10, skip: 10 });
      expect(meta).toEqual({
        page: 2,
        limit: 10,
        total: 100,
        totalPages: 10,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });

    it('should handle first page correctly', () => {
      const meta = createPaginationMeta(50, { page: 1, limit: 10, skip: 0 });
      expect(meta.hasPrevPage).toBe(false);
      expect(meta.hasNextPage).toBe(true);
    });

    it('should handle last page correctly', () => {
      const meta = createPaginationMeta(30, { page: 3, limit: 10, skip: 20 });
      expect(meta.hasNextPage).toBe(false);
      expect(meta.hasPrevPage).toBe(true);
    });

    it('should handle empty results', () => {
      const meta = createPaginationMeta(0, { page: 1, limit: 10, skip: 0 });
      expect(meta.totalPages).toBe(0);
      expect(meta.hasNextPage).toBe(false);
      expect(meta.hasPrevPage).toBe(false);
    });
  });
});

// ──────────────────────────────────────────────────
// Helper Function Tests
// ──────────────────────────────────────────────────

describe('Helpers', () => {
  describe('decimalToNumber', () => {
    it('should convert Prisma Decimal to number', () => {
      const decimal = new Decimal('1234.56');
      expect(decimalToNumber(decimal)).toBe(1234.56);
    });

    it('should handle zero', () => {
      expect(decimalToNumber(new Decimal('0'))).toBe(0);
    });
  });

  describe('toNumberOrUndefined', () => {
    it('should convert valid string to number', () => {
      expect(toNumberOrUndefined('42.5')).toBe(42.5);
    });

    it('should return undefined for undefined input', () => {
      expect(toNumberOrUndefined(undefined)).toBeUndefined();
    });

    it('should return undefined for empty string', () => {
      expect(toNumberOrUndefined('')).toBeUndefined();
    });

    it('should return undefined for invalid number', () => {
      expect(toNumberOrUndefined('abc')).toBeUndefined();
    });
  });

  describe('stripUndefined', () => {
    it('should remove undefined and null values', () => {
      const obj = { a: 1, b: undefined, c: null, d: 'hello' };
      expect(stripUndefined(obj)).toEqual({ a: 1, d: 'hello' });
    });

    it('should keep falsy but defined values', () => {
      const obj = { a: 0, b: '', c: false };
      expect(stripUndefined(obj)).toEqual({ a: 0, b: '', c: false });
    });
  });

  describe('buildDateFilter', () => {
    it('should create gte filter for startDate', () => {
      const filter = buildDateFilter('2026-01-01');
      expect(filter).toHaveProperty('gte');
      expect(filter?.gte).toBeInstanceOf(Date);
    });

    it('should create lte filter for endDate', () => {
      const filter = buildDateFilter(undefined, '2026-12-31');
      expect(filter).toHaveProperty('lte');
    });

    it('should create both filters', () => {
      const filter = buildDateFilter('2026-01-01', '2026-12-31');
      expect(filter).toHaveProperty('gte');
      expect(filter).toHaveProperty('lte');
    });

    it('should return undefined when no dates', () => {
      expect(buildDateFilter()).toBeUndefined();
    });
  });

  describe('maskEmail', () => {
    it('should mask email correctly', () => {
      expect(maskEmail('john@example.com')).toBe('j***@example.com');
    });

    it('should handle short email', () => {
      expect(maskEmail('a@b.com')).toBe('a***@b.com');
    });

    it('should handle invalid email gracefully', () => {
      expect(maskEmail('noatsign')).toBe('***');
    });
  });
});
