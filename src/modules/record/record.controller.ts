import { Request, Response } from 'express';
import { recordService } from './record.service';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { ApiResponse } from '../../shared/responses/ApiResponse';

// ──────────────────────────────────────────────────
// Financial Record Controller
// ──────────────────────────────────────────────────

export class RecordController {
  private getParamId(req: Request): string {
    const { id } = req.params as { id: string | string[] };
    return Array.isArray(id) ? id[0] : id;
  }

  /**
   * @swagger
   * /records:
   *   get:
   *     tags: [Financial Records]
   *     summary: List financial records (paginated, filterable)
   *     parameters:
   *       - in: query
   *         name: page
   *         schema: { type: integer, default: 1 }
   *       - in: query
   *         name: limit
   *         schema: { type: integer, default: 10 }
   *       - in: query
   *         name: type
   *         schema: { type: string, enum: [INCOME, EXPENSE] }
   *       - in: query
   *         name: categoryId
   *         schema: { type: string, format: uuid }
   *       - in: query
   *         name: startDate
   *         schema: { type: string, format: date }
   *         description: "YYYY-MM-DD"
   *       - in: query
   *         name: endDate
   *         schema: { type: string, format: date }
   *         description: "YYYY-MM-DD"
   *       - in: query
   *         name: minAmount
   *         schema: { type: number }
   *       - in: query
   *         name: maxAmount
   *         schema: { type: number }
   *       - in: query
   *         name: search
   *         schema: { type: string }
   *         description: Search in notes
   *       - in: query
   *         name: sortBy
   *         schema: { type: string, enum: [date, amount, createdAt, type], default: date }
   *       - in: query
   *         name: sortOrder
   *         schema: { type: string, enum: [asc, desc], default: desc }
   *     responses:
   *       200:
   *         description: Paginated list of records
   */
  list = asyncHandler(async (req: Request, res: Response) => {
    const { records, meta } = await recordService.listRecords(req.query as any);
    ApiResponse.paginated(res, records, meta, 'Records fetched successfully');
  });

  /**
   * @swagger
   * /records/{id}:
   *   get:
   *     tags: [Financial Records]
   *     summary: Get financial record details
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Record details
   *       404:
   *         description: Record not found
   */
  getById = asyncHandler(async (req: Request, res: Response) => {
    const record = await recordService.getRecordById(this.getParamId(req));
    ApiResponse.success(res, record, 'Record fetched successfully');
  });

  /**
   * @swagger
   * /records:
   *   post:
   *     tags: [Financial Records]
   *     summary: Create a financial record
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [amount, type, categoryId, date]
   *             properties:
   *               amount: { type: number, example: 5000.00 }
   *               type: { type: string, enum: [INCOME, EXPENSE] }
   *               categoryId: { type: string, format: uuid }
   *               date: { type: string, format: date, example: "2026-04-01" }
   *               notes: { type: string, example: "Monthly salary" }
   *     responses:
   *       201:
   *         description: Record created
   *       400:
   *         description: Invalid category or data
   */
  create = asyncHandler(async (req: Request, res: Response) => {
    const record = await recordService.createRecord(req.body, req.user!.id);
    ApiResponse.created(res, record, 'Record created successfully');
  });

  /**
   * @swagger
   * /records/{id}:
   *   patch:
   *     tags: [Financial Records]
   *     summary: Update a financial record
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
   *               amount: { type: number }
   *               type: { type: string, enum: [INCOME, EXPENSE] }
   *               categoryId: { type: string, format: uuid }
   *               date: { type: string, format: date }
   *               notes: { type: string }
   *     responses:
   *       200:
   *         description: Record updated
   */
  update = asyncHandler(async (req: Request, res: Response) => {
    const record = await recordService.updateRecord(this.getParamId(req), req.body, req.user!.id);
    ApiResponse.success(res, record, 'Record updated successfully');
  });

  /**
   * @swagger
   * /records/{id}:
   *   delete:
   *     tags: [Financial Records]
   *     summary: Soft delete a financial record
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Record deleted
   *       404:
   *         description: Record not found
   */
  delete = asyncHandler(async (req: Request, res: Response) => {
    await recordService.deleteRecord(this.getParamId(req), req.user!.id);
    ApiResponse.success(res, null, 'Record deleted successfully');
  });

  // ─── Category Endpoints ───────────────────────

  /**
   * @swagger
   * /categories:
   *   get:
   *     tags: [Categories]
   *     summary: List all categories
   *     responses:
   *       200:
   *         description: List of categories
   */
  listCategories = asyncHandler(async (_req: Request, res: Response) => {
    const categories = await recordService.listCategories();
    ApiResponse.success(res, categories, 'Categories fetched successfully');
  });

  /**
   * @swagger
   * /categories:
   *   post:
   *     tags: [Categories]
   *     summary: Create a new category
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [name]
   *             properties:
   *               name: { type: string, example: "Rent" }
   *               type: { type: string, enum: [INCOME, EXPENSE, BOTH], default: BOTH }
   *               description: { type: string }
   *     responses:
   *       201:
   *         description: Category created
   *       409:
   *         description: Category already exists
   */
  createCategory = asyncHandler(async (req: Request, res: Response) => {
    const category = await recordService.createCategory(req.body, req.user!.id);
    ApiResponse.created(res, category, 'Category created successfully');
  });
}

export const recordController = new RecordController();
