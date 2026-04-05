import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} from '../../src/modules/auth/auth.validation';
import {
  createRecordSchema,
  updateRecordSchema,
  listRecordsQuerySchema,
  createCategorySchema,
} from '../../src/modules/record/record.validation';
import {
  createUserSchema,
  updateUserStatusSchema,
  updateUserRoleSchema,
} from '../../src/modules/user/user.validation';

// ──────────────────────────────────────────────────
// Validation Schema Unit Tests
// ──────────────────────────────────────────────────

describe('Auth Validation', () => {
  describe('registerSchema', () => {
    const validInput = {
      email: 'Test@Example.com',
      password: 'StrongP@ss1',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should accept valid input and normalize email', () => {
      const result = registerSchema.parse(validInput);
      expect(result.email).toBe('test@example.com');
      expect(result.firstName).toBe('John');
    });

    it('should reject weak password (no uppercase)', () => {
      const result = registerSchema.safeParse({
        ...validInput,
        password: 'weakpass1!',
      });
      expect(result.success).toBe(false);
    });

    it('should reject weak password (no special char)', () => {
      const result = registerSchema.safeParse({
        ...validInput,
        password: 'WeakPass1',
      });
      expect(result.success).toBe(false);
    });

    it('should reject short password', () => {
      const result = registerSchema.safeParse({
        ...validInput,
        password: 'Ab1!',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid email', () => {
      const result = registerSchema.safeParse({
        ...validInput,
        email: 'not-an-email',
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing fields', () => {
      const result = registerSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('should accept valid login', () => {
      const result = loginSchema.parse({
        email: 'user@test.com',
        password: 'password',
      });
      expect(result.email).toBe('user@test.com');
    });

    it('should reject empty password', () => {
      const result = loginSchema.safeParse({
        email: 'user@test.com',
        password: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('changePasswordSchema', () => {
    it('should accept valid password change', () => {
      const result = changePasswordSchema.parse({
        currentPassword: 'OldP@ss1',
        newPassword: 'NewP@ss1',
        confirmPassword: 'NewP@ss1',
      });
      expect(result.newPassword).toBe('NewP@ss1');
    });

    it('should reject mismatched passwords', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldP@ss1',
        newPassword: 'NewP@ss1',
        confirmPassword: 'Different@1',
      });
      expect(result.success).toBe(false);
    });

    it('should reject same old and new password', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'SameP@ss1',
        newPassword: 'SameP@ss1',
        confirmPassword: 'SameP@ss1',
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('Record Validation', () => {
  describe('createRecordSchema', () => {
    const validRecord = {
      amount: 5000,
      type: 'INCOME',
      categoryId: '550e8400-e29b-41d4-a716-446655440000',
      date: '2026-04-01',
      notes: 'Salary payment',
    };

    it('should accept valid record', () => {
      const result = createRecordSchema.parse(validRecord);
      expect(result.amount).toBe(5000);
    });

    it('should reject negative amount', () => {
      const result = createRecordSchema.safeParse({
        ...validRecord,
        amount: -100,
      });
      expect(result.success).toBe(false);
    });

    it('should reject zero amount', () => {
      const result = createRecordSchema.safeParse({
        ...validRecord,
        amount: 0,
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid type', () => {
      const result = createRecordSchema.safeParse({
        ...validRecord,
        type: 'INVALID',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid date format', () => {
      const result = createRecordSchema.safeParse({
        ...validRecord,
        date: '01/04/2026',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid UUID for categoryId', () => {
      const result = createRecordSchema.safeParse({
        ...validRecord,
        categoryId: 'not-a-uuid',
      });
      expect(result.success).toBe(false);
    });

    it('should allow optional notes', () => {
      const { notes, ...withoutNotes } = validRecord;
      const result = createRecordSchema.safeParse(withoutNotes);
      expect(result.success).toBe(true);
    });
  });

  describe('updateRecordSchema', () => {
    it('should accept partial updates', () => {
      const result = updateRecordSchema.parse({ amount: 3000 });
      expect(result.amount).toBe(3000);
    });

    it('should accept empty update (no fields)', () => {
      const result = updateRecordSchema.parse({});
      expect(result).toBeDefined();
    });
  });

  describe('listRecordsQuerySchema', () => {
    it('should provide defaults', () => {
      const result = listRecordsQuerySchema.parse({});
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.sortBy).toBe('date');
      expect(result.sortOrder).toBe('desc');
    });

    it('should accept valid filters', () => {
      const result = listRecordsQuerySchema.parse({
        type: 'INCOME',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        minAmount: '1000',
        maxAmount: '50000',
      });
      expect(result.type).toBe('INCOME');
      expect(result.minAmount).toBe(1000);
    });
  });

  describe('createCategorySchema', () => {
    it('should accept valid category', () => {
      const result = createCategorySchema.parse({
        name: 'Travel',
        type: 'EXPENSE',
        description: 'Travel expenses',
      });
      expect(result.name).toBe('Travel');
    });

    it('should default type to BOTH', () => {
      const result = createCategorySchema.parse({ name: 'General' });
      expect(result.type).toBe('BOTH');
    });

    it('should reject empty name', () => {
      const result = createCategorySchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
    });
  });
});

describe('User Validation', () => {
  describe('createUserSchema', () => {
    it('should accept valid user with role', () => {
      const result = createUserSchema.parse({
        email: 'new@test.com',
        password: 'password',
        firstName: 'New',
        lastName: 'User',
        role: 'ANALYST',
      });
      expect(result.role).toBe('ANALYST');
    });

    it('should reject invalid role', () => {
      const result = createUserSchema.safeParse({
        email: 'new@test.com',
        password: 'password',
        firstName: 'New',
        lastName: 'User',
        role: 'SUPERADMIN',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('updateUserStatusSchema', () => {
    it('should accept valid statuses', () => {
      expect(updateUserStatusSchema.parse({ status: 'ACTIVE' }).status).toBe('ACTIVE');
      expect(updateUserStatusSchema.parse({ status: 'INACTIVE' }).status).toBe('INACTIVE');
      expect(updateUserStatusSchema.parse({ status: 'SUSPENDED' }).status).toBe('SUSPENDED');
    });

    it('should reject invalid status', () => {
      const result = updateUserStatusSchema.safeParse({ status: 'BANNED' });
      expect(result.success).toBe(false);
    });
  });

  describe('updateUserRoleSchema', () => {
    it('should accept valid roles', () => {
      expect(updateUserRoleSchema.parse({ role: 'ADMIN' }).role).toBe('ADMIN');
      expect(updateUserRoleSchema.parse({ role: 'VIEWER' }).role).toBe('VIEWER');
    });
  });
});
