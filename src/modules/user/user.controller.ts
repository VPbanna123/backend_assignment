import { Request, Response } from 'express';
import { userService } from './user.service';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { ApiResponse } from '../../shared/responses/ApiResponse';

// ──────────────────────────────────────────────────
// User Controller — Admin Operations
// ──────────────────────────────────────────────────

export class UserController {
  private getParamId(req: Request): string {
    const { id } = req.params as { id: string | string[] };
    return Array.isArray(id) ? id[0] : id;
  }

  /**
   * @swagger
   * /users:
   *   get:
   *     tags: [Users]
   *     summary: List all users (paginated, filterable)
   *     parameters:
   *       - in: query
   *         name: page
   *         schema: { type: integer, default: 1 }
   *       - in: query
   *         name: limit
   *         schema: { type: integer, default: 10 }
   *       - in: query
   *         name: search
   *         schema: { type: string }
   *         description: Search by email, first name, or last name
   *       - in: query
   *         name: status
   *         schema: { type: string, enum: [ACTIVE, INACTIVE, SUSPENDED] }
   *       - in: query
   *         name: role
   *         schema: { type: string, enum: [ADMIN, ANALYST, VIEWER] }
   *       - in: query
   *         name: sortBy
   *         schema: { type: string, enum: [createdAt, email, firstName, lastName], default: createdAt }
   *       - in: query
   *         name: sortOrder
   *         schema: { type: string, enum: [asc, desc], default: desc }
   *     responses:
   *       200:
   *         description: Users list
   */
  list = asyncHandler(async (req: Request, res: Response) => {
    const { users, meta } = await userService.listUsers(req.query as any);
    ApiResponse.paginated(res, users, meta, 'Users fetched successfully');
  });

  /**
   * @swagger
   * /users/{id}:
   *   get:
   *     tags: [Users]
   *     summary: Get user details
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: User details
   *       404:
   *         description: User not found
   */
  getById = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.getUserById(this.getParamId(req));
    ApiResponse.success(res, user, 'User fetched successfully');
  });

  /**
   * @swagger
   * /users:
   *   post:
   *     tags: [Users]
   *     summary: Create a new user with role
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [email, password, firstName, lastName, role]
   *             properties:
   *               email: { type: string, format: email }
   *               password: { type: string, minLength: 8 }
   *               firstName: { type: string }
   *               lastName: { type: string }
   *               role: { type: string, enum: [ADMIN, ANALYST, VIEWER] }
   *     responses:
   *       201:
   *         description: User created
   *       409:
   *         description: Email already exists
   */
  create = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.createUser(req.body, req.user!.id);
    ApiResponse.created(res, user, 'User created successfully');
  });

  /**
   * @swagger
   * /users/{id}:
   *   patch:
   *     tags: [Users]
   *     summary: Update user details
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               firstName: { type: string }
   *               lastName: { type: string }
   *               email: { type: string, format: email }
   *     responses:
   *       200:
   *         description: User updated
   */
  update = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.updateUser(this.getParamId(req), req.body, req.user!.id);
    ApiResponse.success(res, user, 'User updated successfully');
  });

  /**
   * @swagger
   * /users/{id}/status:
   *   patch:
   *     tags: [Users]
   *     summary: Update user status
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [status]
   *             properties:
   *               status: { type: string, enum: [ACTIVE, INACTIVE, SUSPENDED] }
   *     responses:
   *       200:
   *         description: Status updated
   */
  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.updateStatus(this.getParamId(req), req.body, req.user!.id);
    ApiResponse.success(res, user, 'User status updated successfully');
  });

  /**
   * @swagger
   * /users/{id}/role:
   *   patch:
   *     tags: [Users]
   *     summary: Change user role
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [role]
   *             properties:
   *               role: { type: string, enum: [ADMIN, ANALYST, VIEWER] }
   *     responses:
   *       200:
   *         description: Role updated
   */
  updateRole = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.updateRole(this.getParamId(req), req.body, req.user!.id);
    ApiResponse.success(res, user, 'User role updated successfully');
  });

  /**
   * @swagger
   * /users/{id}:
   *   delete:
   *     tags: [Users]
   *     summary: Soft delete a user
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: User deleted
   *       404:
   *         description: User not found
   */
  delete = asyncHandler(async (req: Request, res: Response) => {
    await userService.deleteUser(this.getParamId(req), req.user!.id);
    ApiResponse.success(res, null, 'User deleted successfully');
  });
}

export const userController = new UserController();
