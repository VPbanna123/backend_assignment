// ──────────────────────────────────────────────────
// Dashboard Types
// ──────────────────────────────────────────────────

export interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  totalRecords: number;
  incomeCount: number;
  expenseCount: number;
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  type: string;
  total: number;
  count: number;
  percentage: number;
}

export interface MonthlyTrend {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  net: number;
}

export interface RecentActivity {
  id: string;
  amount: number;
  type: string;
  category: string;
  date: string;
  notes: string | null;
  createdBy: string;
  createdAt: Date;
}
