import { Router } from 'express';
import { dashboardController } from './dashboard.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';

// ──────────────────────────────────────────────────
// Dashboard Routes — /api/v1/dashboard
// ──────────────────────────────────────────────────

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

// Summary, breakdown, trends — ADMIN and ANALYST only
router.get('/summary', authorizeRoles('ADMIN', 'ANALYST'), dashboardController.getSummary);
router.get(
  '/category-breakdown',
  authorizeRoles('ADMIN', 'ANALYST'),
  dashboardController.getCategoryBreakdown,
);
router.get(
  '/monthly-trends',
  authorizeRoles('ADMIN', 'ANALYST'),
  dashboardController.getMonthlyTrends,
);

// Recent activity — all authenticated roles
router.get('/recent-activity', dashboardController.getRecentActivity);

export default router;
