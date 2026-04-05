import winston from 'winston';
import path from 'path';

// ─── Custom Format ───────────────────────────────

const customFormat = winston.format.printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level.toUpperCase()}]: ${message}${metaStr}`;
});

// ─── Logger Instance ─────────────────────────────

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
  ),
  defaultMeta: { service: 'zorvyn-finance' },
  transports: [
    // Console transport — always enabled
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        customFormat,
      ),
    }),

    // File transports — only in non-test environments
    ...(process.env.NODE_ENV !== 'test'
      ? [
          new winston.transports.File({
            filename: path.join(process.cwd(), 'logs', 'error.log'),
            level: 'error',
            format: winston.format.combine(winston.format.json()),
            maxsize: 5242880, // 5MB
            maxFiles: 5,
          }),
          new winston.transports.File({
            filename: path.join(process.cwd(), 'logs', 'combined.log'),
            format: winston.format.combine(winston.format.json()),
            maxsize: 5242880,
            maxFiles: 5,
          }),
        ]
      : []),
  ],
});

// ─── Morgan Stream ───────────────────────────────

export const morganStream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};
