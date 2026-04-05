import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env';
import { morganStream } from './config/logger';
import { swaggerSpec } from './config/swagger';
import { globalRateLimiter } from './middleware/rateLimiter.middleware';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.middleware';

// Import routes
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/user/user.routes';
import recordRoutes from './modules/record/record.routes';
import { categoryRouter } from './modules/record/record.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';

// ──────────────────────────────────────────────────
// Express App Configuration
// ──────────────────────────────────────────────────

const app = express();

// ─── Security Middleware ─────────────────────────

app.use(helmet());
app.use(
  cors({
    origin: env.NODE_ENV === 'production' ? false : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);

// ─── Body Parsing ────────────────────────────────

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// ─── Logging ─────────────────────────────────────

if (env.NODE_ENV !== 'test') {
  app.use(
    morgan('short', {
      stream: morganStream,
    }),
  );
}

// ─── Rate Limiting ───────────────────────────────

app.use(globalRateLimiter);

// ─── Trust Proxy (for rate limiter behind reverse proxy) ─

app.set('trust proxy', 1);

// ─── Health Check ────────────────────────────────

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Zorvyn Finance API is running',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// ─── API Documentation ──────────────────────────

app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Zorvyn Finance API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
    explorer: true,
  }),
);

// Serve raw OpenAPI spec
app.get('/api/docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ─── API Routes ──────────────────────────────────

const API_PREFIX = '/api/v1';

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/records`, recordRoutes);
app.use(`${API_PREFIX}/categories`, categoryRouter);
app.use(`${API_PREFIX}/dashboard`, dashboardRoutes);

// ─── 404 & Error Handling ────────────────────────

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
