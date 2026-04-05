import { Decimal } from '@prisma/client/runtime/library';

// ──────────────────────────────────────────────────
// General Helper Functions
// ──────────────────────────────────────────────────

/**
 * Safely converts a Prisma Decimal to a plain number for JSON responses.
 */
export function decimalToNumber(value: Decimal): number {
  return parseFloat(value.toString());
}

/**
 * Converts a string to a number, returning undefined if invalid.
 */
export function toNumberOrUndefined(value: string | undefined): number | undefined {
  if (value === undefined || value === '') return undefined;
  const num = parseFloat(value);
  return isNaN(num) ? undefined : num;
}

/**
 * Strips null/undefined fields from an object for cleaner updates.
 */
export function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null),
  ) as Partial<T>;
}

/**
 * Generates a date range filter for Prisma from startDate/endDate query params.
 */
export function buildDateFilter(startDate?: string, endDate?: string) {
  const filter: { gte?: Date; lte?: Date } = {};

  if (startDate) {
    filter.gte = new Date(startDate);
  }
  if (endDate) {
    filter.lte = new Date(endDate);
  }

  return Object.keys(filter).length > 0 ? filter : undefined;
}

/**
 * Delays execution (useful for test scenarios).
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Masks sensitive data for logging (e.g., email → u***@domain.com).
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  return `${local[0]}***@${domain}`;
}
