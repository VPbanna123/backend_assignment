import { prisma } from '../../config/database';
import { decimalToNumber } from '../../shared/utils/helpers';
import {
  DashboardSummary,
  CategoryBreakdown,
  MonthlyTrend,
  RecentActivity,
} from './dashboard.types';

// ──────────────────────────────────────────────────
// Dashboard Service — Analytics & Aggregations
// ──────────────────────────────────────────────────

export class DashboardService {
  // ─── Summary (Income, Expenses, Net Balance) ──

  async getSummary(): Promise<DashboardSummary> {
    const [incomeResult, expenseResult, totalRecords, incomeCount, expenseCount] =
      await Promise.all([
        prisma.financialRecord.aggregate({
          where: { type: 'INCOME', deletedAt: null },
          _sum: { amount: true },
        }),
        prisma.financialRecord.aggregate({
          where: { type: 'EXPENSE', deletedAt: null },
          _sum: { amount: true },
        }),
        prisma.financialRecord.count({ where: { deletedAt: null } }),
        prisma.financialRecord.count({ where: { type: 'INCOME', deletedAt: null } }),
        prisma.financialRecord.count({ where: { type: 'EXPENSE', deletedAt: null } }),
      ]);

    const totalIncome = incomeResult._sum.amount
      ? decimalToNumber(incomeResult._sum.amount)
      : 0;
    const totalExpenses = expenseResult._sum.amount
      ? decimalToNumber(expenseResult._sum.amount)
      : 0;

    return {
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      totalRecords,
      incomeCount,
      expenseCount,
    };
  }

  // ─── Category-wise Breakdown ──────────────────

  async getCategoryBreakdown(): Promise<CategoryBreakdown[]> {
    const results = await prisma.financialRecord.groupBy({
      by: ['categoryId', 'type'],
      where: { deletedAt: null },
      _sum: { amount: true },
      _count: { id: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    // Get category names
    const categoryIds = [...new Set(results.map((r) => r.categoryId))];
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, name: true },
    });

    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

    // Calculate grand total for percentage
    const grandTotal = results.reduce(
      (sum, r) => sum + (r._sum.amount ? decimalToNumber(r._sum.amount) : 0),
      0,
    );

    return results.map((r) => {
      const total = r._sum.amount ? decimalToNumber(r._sum.amount) : 0;
      return {
        categoryId: r.categoryId,
        categoryName: categoryMap.get(r.categoryId) || 'Unknown',
        type: r.type,
        total,
        count: r._count.id,
        percentage: grandTotal > 0 ? Math.round((total / grandTotal) * 10000) / 100 : 0,
      };
    });
  }

  // ─── Monthly Trends ───────────────────────────

  async getMonthlyTrends(months: number = 12): Promise<MonthlyTrend[]> {
    // Calculate start date
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months + 1);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    // Use raw query for efficient monthly aggregation
    const results = await prisma.$queryRaw<
      Array<{
        month: string;
        type: string;
        total: number;
      }>
    >`
      SELECT 
        TO_CHAR(date, 'YYYY-MM') as month,
        type,
        COALESCE(SUM(amount), 0)::float as total
      FROM financial_records
      WHERE deleted_at IS NULL
        AND date >= ${startDate}
      GROUP BY TO_CHAR(date, 'YYYY-MM'), type
      ORDER BY month ASC
    `;

    // Pivot into monthly trends
    const trendMap = new Map<string, { income: number; expense: number }>();

    // Pre-fill all months
    for (let i = 0; i < months; i++) {
      const d = new Date(startDate);
      d.setMonth(startDate.getMonth() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      trendMap.set(key, { income: 0, expense: 0 });
    }

    // Fill with actual data
    for (const row of results) {
      const existing = trendMap.get(row.month) || { income: 0, expense: 0 };
      if (row.type === 'INCOME') {
        existing.income = Number(row.total);
      } else {
        existing.expense = Number(row.total);
      }
      trendMap.set(row.month, existing);
    }

    return Array.from(trendMap.entries()).map(([month, data]) => ({
      month,
      income: data.income,
      expense: data.expense,
      net: data.income - data.expense,
    }));
  }

  // ─── Recent Activity ──────────────────────────

  async getRecentActivity(limit: number = 10): Promise<RecentActivity[]> {
    const records = await prisma.financialRecord.findMany({
      where: { deletedAt: null },
      include: {
        category: { select: { name: true } },
        user: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 50),
    });

    return records.map((r) => ({
      id: r.id,
      amount: decimalToNumber(r.amount),
      type: r.type,
      category: r.category.name,
      date: r.date.toISOString().split('T')[0],
      notes: r.notes,
      createdBy: `${r.user.firstName} ${r.user.lastName}`,
      createdAt: r.createdAt,
    }));
  }
}

export const dashboardService = new DashboardService();
