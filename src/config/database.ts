import { PrismaClient } from '@prisma/client';
import { env } from './env';
import { logger } from './logger';

// ─── Prisma Singleton ────────────────────────────

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      env.NODE_ENV === 'development'
        ? [
            { level: 'query', emit: 'event' },
            { level: 'error', emit: 'stdout' },
            { level: 'warn', emit: 'stdout' },
          ]
        : [{ level: 'error', emit: 'stdout' }],
  });

// Log queries in development
if (env.NODE_ENV === 'development') {
  (prisma as any).$on('query', (e: any) => {
    logger.debug(`Query: ${e.query}`, { duration: `${e.duration}ms` });
  });
}

// Preserve singleton in dev (hot-reload)
if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// ─── Graceful Shutdown ───────────────────────────

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  logger.info('📦 Database disconnected');
}

export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info('📦 Database connected successfully');
  } catch (error) {
    logger.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}
