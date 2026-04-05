import { Request, Response } from 'express';
import { dashboardService } from './dashboard.service';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { ApiResponse } from '../../shared/responses/ApiResponse';

// ──────────────────────────────────────────────────
// Dashboard Controller
// ──────────────────────────────────────────────────

export class DashboardController {
  /**
   * @swagger
   * /dashboard/summary:
   *   get:
   *     tags: [Dashboard]
   *     summary: Get financial summary (income, expenses, net balance)
   *     responses:
   *       200:
   *         description: Financial summary
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 totalIncome: { type: number }
   *                 totalExpenses: { type: number }
   *                 netBalance: { type: number }
   *                 totalRecords: { type: integer }
   *                 incomeCount: { type: integer }
   *                 expenseCount: { type: integer }
   */
  getSummary = asyncHandler(async (_req: Request, res: Response) => {
    const summary = await dashboardService.getSummary();
    ApiResponse.success(res, summary, 'Dashboard summary fetched successfully');
  });

  /**
   * @swagger
   * /dashboard/category-breakdown:
   *   get:
   *     tags: [Dashboard]
   *     summary: Get category-wise financial breakdown
   *     responses:
   *       200:
   *         description: Category breakdown with totals and percentages
   */
  getCategoryBreakdown = asyncHandler(async (_req: Request, res: Response) => {
    const breakdown = await dashboardService.getCategoryBreakdown();
    ApiResponse.success(res, breakdown, 'Category breakdown fetched successfully');
  });

  /**
   * @swagger
   * /dashboard/monthly-trends:
   *   get:
   *     tags: [Dashboard]
   *     summary: Get monthly income/expense trends
   *     parameters:
   *       - in: query
   *         name: months
   *         schema: { type: integer, default: 12, minimum: 1, maximum: 24 }
   *         description: Number of months to include
   *     responses:
   *       200:
   *         description: Monthly trend data
   */
  getMonthlyTrends = asyncHandler(async (req: Request, res: Response) => {
    const months = Math.min(24, Math.max(1, parseInt(req.query.months as string) || 12));
    const trends = await dashboardService.getMonthlyTrends(months);
    ApiResponse.success(res, trends, 'Monthly trends fetched successfully');
  });

  /**
   * @swagger
   * /dashboard/recent-activity:
   *   get:
   *     tags: [Dashboard]
   *     summary: Get recent financial activity
   *     parameters:
   *       - in: query
   *         name: limit
   *         schema: { type: integer, default: 10, minimum: 1, maximum: 50 }
   *         description: Number of recent records to return
   *     responses:
   *       200:
   *         description: Recent financial activity
   */
  getRecentActivity = asyncHandler(async (req: Request, res: Response) => {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));
    const activity = await dashboardService.getRecentActivity(limit);
    ApiResponse.success(res, activity, 'Recent activity fetched successfully');
  });
}

export const dashboardController = new DashboardController();
