import { PrismaClient } from '@prisma/client';

// ──────────────────────────────────────────────────
// Test Setup & Teardown
// ──────────────────────────────────────────────────

const prisma = new PrismaClient();

beforeAll(async () => {
  // Ensure test database is connected
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-for-testing';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-testing';
process.env.JWT_ACCESS_EXPIRY = '15m';
process.env.JWT_REFRESH_EXPIRY = '7d';
