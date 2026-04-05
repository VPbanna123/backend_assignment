import { Router } from 'express';
import { recordController } from './record.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';
import { validate, validateMultiple } from '../../middleware/validate.middleware';
import { writeRateLimiter } from '../../middleware/rateLimiter.middleware';
import {
  createRecordSchema,
  updateRecordSchema,
  recordIdParamSchema,
  listRecordsQuerySchema,
  createCategorySchema,
} from './record.validation';

// ──────────────────────────────────────────────────
// Financial Record Routes — /api/v1/records
// ──────────────────────────────────────────────────

const router = Router();

// All routes require authentication
router.use(authenticate);

// Read routes — accessible by all roles (VIEWER, ANALYST, ADMIN)
router.get(
  '/',
  validate(listRecordsQuerySchema, 'query'),
  recordController.list,
);

router.get(
  '/:id',
  validate(recordIdParamSchema, 'params'),
  recordController.getById,
);

// Write routes — ADMIN only
router.post(
  '/',
  authorizeRoles('ADMIN'),
  writeRateLimiter,
  validate(createRecordSchema),
  recordController.create,
);

router.patch(
  '/:id',
  authorizeRoles('ADMIN'),
  writeRateLimiter,
  validateMultiple({ params: recordIdParamSchema, body: updateRecordSchema }),
  recordController.update,
);

router.delete(
  '/:id',
  authorizeRoles('ADMIN'),
  writeRateLimiter,
  validate(recordIdParamSchema, 'params'),
  recordController.delete,
);

export default router;

// ──────────────────────────────────────────────────
// Category Routes — /api/v1/categories
// ──────────────────────────────────────────────────

export const categoryRouter = Router();

categoryRouter.use(authenticate);

// List categories — any authenticated user
categoryRouter.get('/', recordController.listCategories);

// Create category — ADMIN only
categoryRouter.post(
  '/',
  authorizeRoles('ADMIN'),
  writeRateLimiter,
  validate(createCategorySchema),
  recordController.createCategory,
);
