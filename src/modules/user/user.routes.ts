import { Router } from 'express';
import { userController } from './user.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorizeRoles } from '../../middleware/rbac.middleware';
import { validate, validateMultiple } from '../../middleware/validate.middleware';
import { writeRateLimiter } from '../../middleware/rateLimiter.middleware';
import {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  updateUserRoleSchema,
  userIdParamSchema,
  listUsersQuerySchema,
} from './user.validation';

// ──────────────────────────────────────────────────
// User Routes — /api/v1/users (Admin only)
// ──────────────────────────────────────────────────

const router = Router();

// All routes require authentication + admin role
router.use(authenticate, authorizeRoles('ADMIN'));

router.get(
  '/',
  validate(listUsersQuerySchema, 'query'),
  userController.list,
);

router.get(
  '/:id',
  validate(userIdParamSchema, 'params'),
  userController.getById,
);

router.post(
  '/',
  writeRateLimiter,
  validate(createUserSchema),
  userController.create,
);

router.patch(
  '/:id',
  writeRateLimiter,
  validateMultiple({ params: userIdParamSchema, body: updateUserSchema }),
  userController.update,
);

router.patch(
  '/:id/status',
  writeRateLimiter,
  validateMultiple({ params: userIdParamSchema, body: updateUserStatusSchema }),
  userController.updateStatus,
);

router.patch(
  '/:id/role',
  writeRateLimiter,
  validateMultiple({ params: userIdParamSchema, body: updateUserRoleSchema }),
  userController.updateRole,
);

router.delete(
  '/:id',
  writeRateLimiter,
  validate(userIdParamSchema, 'params'),
  userController.delete,
);

export default router;
