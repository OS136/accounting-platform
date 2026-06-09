export interface RouteData {
  pageName: string;
}

export interface WidgetInterface {
  title: string;
  description: string;
  icon: string;
}

export interface RevenueTrendPoint {
  monthKey: string;
  monthLabel: string;
  amount: number;
}

export interface RevenueTopCategory {
  id: number;
  name: string;
  amount: number;
  sharePercent: number;
}

export interface RevenueComparison {
  direction: 'up' | 'down' | 'neutral';
  percent: number | null;
  amount: number;
  label: string;
}

export interface RevenueSummary {
  periodLabel: string;
  primaryAmount: number;
  currency: string;
  comparison: RevenueComparison;
  yearToDateAmount: number;
  invoiceCount: number;
  averageInvoiceAmount: number;
  topCategory: RevenueTopCategory | null;
  trend: RevenueTrendPoint[];
  basis: 'invoiced-net';
  lastUpdatedAt: string;
}
export interface ExpenseSummary {
  periodLabel: string;
  primaryAmount: number;
  currency: string;
  comparison: RevenueComparison;
  yearToDateAmount: number;
  expenseCount: number;
  averageExpenseAmount: number;
  topCategory: RevenueTopCategory | null;
  trend: RevenueTrendPoint[];
  basis: 'actual-cost';
  lastUpdatedAt: string;
}

export interface BalanceSummary {
  periodLabel: string;
  revenueYTD: number;
  expensesYTD: number;
  balance: number;
  currency: string;
}
