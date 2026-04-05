import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { connectDatabase, disconnectDatabase } from './config/database';

// ──────────────────────────────────────────────────
// Server Entry Point
// ──────────────────────────────────────────────────

async function bootstrap(): Promise<void> {
  try {
    // Connect to database
    await connectDatabase();

    // Start HTTP server
    const server = app.listen(env.PORT, () => {
      logger.info(`🚀 Zorvyn Finance API running on http://localhost:${env.PORT}`);
      logger.info(`📚 API Docs: http://localhost:${env.PORT}/api/docs`);
      logger.info(`🩺 Health:   http://localhost:${env.PORT}/health`);
      logger.info(`🌍 Environment: ${env.NODE_ENV}`);
    });

    // ─── Graceful Shutdown ──────────────────────────

    const shutdown = async (signal: string) => {
      logger.info(`\n${signal} received — shutting down gracefully...`);

      server.close(async () => {
        await disconnectDatabase();
        logger.info('✅ Server shut down successfully');
        process.exit(0);
      });

      // Force kill after 10s
      setTimeout(() => {
        logger.error('❌ Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // ─── Unhandled Errors ───────────────────────────

    process.on('unhandledRejection', (reason: unknown) => {
      logger.error('Unhandled Rejection:', reason);
    });

    process.on('uncaughtException', (error: Error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
