import { getDatabase } from "../utils/database";

const SWEDISH_MONTHS: Record<string, string> = {
  "01": "Jan",
  "02": "Feb",
  "03": "Mar",
  "04": "Apr",
  "05": "Maj",
  "06": "Jun",
  "07": "Jul",
  "08": "Aug",
  "09": "Sep",
  "10": "Okt",
  "11": "Nov",
  "12": "Dec",
};

function toMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-");
  return `${SWEDISH_MONTHS[month] ?? month} ${year}`;
}

interface ScalarRow {
  total: number | null;
  count: number | null;
}

interface CategoryRow {
  id: number;
  name: string;
  amount: number;
}

interface TrendRow {
  monthKey: string;
  amount: number;
}

function runQuery<T>(query: string, params: (string | number)[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.all(query, params, (err: Error | null, rows: T[]) => {
      db.close();
      if (err) {
        reject(err);
        return;
      }
      resolve(rows ?? []);
    });
  });
}

function runGet<T>(
  query: string,
  params: (string | number)[],
): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(query, params, (err: Error | null, row: T) => {
      db.close();
      if (err) {
        reject(err);
        return;
      }
      resolve(row ?? null);
    });
  });
}

export interface RevenueSummaryResult {
  periodLabel: string;
  primaryAmount: number;
  currency: string;
  comparison: {
    direction: "up" | "down" | "neutral";
    percent: number | null;
    amount: number;
    label: string;
  };
  yearToDateAmount: number;
  invoiceCount: number;
  averageInvoiceAmount: number;
  topCategory: {
    id: number;
    name: string;
    amount: number;
    sharePercent: number;
  } | null;
  trend: { monthKey: string; monthLabel: string; amount: number }[];
  basis: "invoiced-net";
  lastUpdatedAt: string;
}

export async function getRevenueSummary(
  userId: number,
): Promise<RevenueSummaryResult> {
  const [currentRow, previousRow, ytdRow, categoryRows, trendRows] =
    await Promise.all([
      // Current month revenue + invoice count
      runGet<ScalarRow>(
        `SELECT SUM(price) as total, COUNT(*) as count
       FROM invoices
       WHERE userId = ?
         AND DATE(createdDate) >= DATE('now', 'start of month')
         AND DATE(createdDate) <= DATE('now')`,
        [userId],
      ),

      // Previous month revenue
      runGet<ScalarRow>(
        `SELECT SUM(price) as total, NULL as count
       FROM invoices
       WHERE userId = ?
         AND DATE(createdDate) >= DATE('now', 'start of month', '-1 month')
         AND DATE(createdDate) < DATE('now', 'start of month')`,
        [userId],
      ),

      // Year to date revenue
      runGet<ScalarRow>(
        `SELECT SUM(price) as total, NULL as count
       FROM invoices
       WHERE userId = ?
         AND DATE(createdDate) >= DATE('now', 'start of year')
         AND DATE(createdDate) <= DATE('now')`,
        [userId],
      ),

      // Top category this month
      runQuery<CategoryRow>(
        `SELECT pc.id, pc.name, SUM(i.price) as amount
       FROM invoices i
       JOIN product_categories pc ON pc.id = i.productCategoryId
       WHERE i.userId = ?
         AND DATE(i.createdDate) >= DATE('now', 'start of month')
         AND DATE(i.createdDate) <= DATE('now')
       GROUP BY pc.id, pc.name
       ORDER BY amount DESC
       LIMIT 1`,
        [userId],
      ),

      // 6-month trend
      runQuery<TrendRow>(
        `SELECT strftime('%Y-%m', createdDate) as monthKey, SUM(price) as amount
       FROM invoices
       WHERE userId = ?
         AND DATE(createdDate) >= DATE('now', 'start of month', '-5 months')
       GROUP BY monthKey
       ORDER BY monthKey ASC`,
        [userId],
      ),
    ]);

  const primaryAmount = currentRow?.total ?? 0;
  const invoiceCount = currentRow?.count ?? 0;
  const previousAmount = previousRow?.total ?? 0;
  const yearToDateAmount = ytdRow?.total ?? 0;
  const averageInvoiceAmount =
    invoiceCount > 0 ? primaryAmount / invoiceCount : 0;

  const deltaAmount = primaryAmount - previousAmount;
  let deltaPercent: number | null = null;
  let direction: "up" | "down" | "neutral" = "neutral";

  if (previousAmount !== 0) {
    deltaPercent = (deltaAmount / previousAmount) * 100;
    direction = deltaPercent > 0 ? "up" : deltaPercent < 0 ? "down" : "neutral";
  }

  const topCategoryRaw = categoryRows[0] ?? null;
  const topCategory = topCategoryRaw
    ? {
        id: topCategoryRaw.id,
        name: topCategoryRaw.name,
        amount: topCategoryRaw.amount,
        sharePercent:
          primaryAmount > 0
            ? Math.round((topCategoryRaw.amount / primaryAmount) * 100)
            : 0,
      }
    : null;

  const trend = trendRows.map((row) => ({
    monthKey: row.monthKey,
    monthLabel: toMonthLabel(row.monthKey),
    amount: row.amount,
  }));

  const now = new Date();
  const periodLabel = `${SWEDISH_MONTHS[String(now.getMonth() + 1).padStart(2, "0")]} ${now.getFullYear()}`;

  return {
    periodLabel,
    primaryAmount,
    currency: "SEK",
    comparison: {
      direction,
      percent:
        deltaPercent !== null ? Math.round(deltaPercent * 10) / 10 : null,
      amount: deltaAmount,
      label: "mot förra månaden",
    },
    yearToDateAmount,
    invoiceCount,
    averageInvoiceAmount: Math.round(averageInvoiceAmount),
    topCategory,
    trend,
    basis: "invoiced-net",
    lastUpdatedAt: now.toISOString(),
  };
}
export interface ExpenseSummaryResult {
  periodLabel: string;
  primaryAmount: number;
  currency: string;
  comparison: {
    direction: "up" | "down" | "neutral";
    percent: number | null;
    amount: number;
    label: string;
  };
  yearToDateAmount: number;
  expenseCount: number;
  averageExpenseAmount: number;
  topCategory: {
    id: number;
    name: string;
    amount: number;
    sharePercent: number;
  } | null;
  trend: { monthKey: string; monthLabel: string; amount: number }[];
  basis: "actual-cost";
  lastUpdatedAt: string;
}

export async function getExpenseSummary(
  userId: number,
): Promise<ExpenseSummaryResult> {
  const [currentRow, previousRow, ytdRow, categoryRows, trendRows] =
    await Promise.all([
      runGet<ScalarRow>(
        `SELECT SUM(price) as total, COUNT(*) as count
         FROM expenses
         WHERE userId = ?
           AND DATE(expenseDate) >= DATE('now', 'start of month')
           AND DATE(expenseDate) <= DATE('now')`,
        [userId],
      ),
      runGet<ScalarRow>(
        `SELECT SUM(price) as total, NULL as count
         FROM expenses
         WHERE userId = ?
           AND DATE(expenseDate) >= DATE('now', 'start of month', '-1 month')
           AND DATE(expenseDate) < DATE('now', 'start of month')`,
        [userId],
      ),
      runGet<ScalarRow>(
        `SELECT SUM(price) as total, NULL as count
         FROM expenses
         WHERE userId = ?
           AND DATE(expenseDate) >= DATE('now', 'start of year')
           AND DATE(expenseDate) <= DATE('now')`,
        [userId],
      ),
      runQuery<CategoryRow>(
        `SELECT pc.id, pc.name, SUM(e.price) as amount
         FROM expenses e
         JOIN product_categories pc ON pc.id = e.productCategoryId
         WHERE e.userId = ?
           AND DATE(e.expenseDate) >= DATE('now', 'start of month')
           AND DATE(e.expenseDate) <= DATE('now')
         GROUP BY pc.id, pc.name
         ORDER BY amount DESC
         LIMIT 1`,
        [userId],
      ),
      runQuery<TrendRow>(
        `SELECT strftime('%Y-%m', expenseDate) as monthKey, SUM(price) as amount
         FROM expenses
         WHERE userId = ?
           AND DATE(expenseDate) >= DATE('now', 'start of month', '-5 months')
         GROUP BY monthKey
         ORDER BY monthKey ASC`,
        [userId],
      ),
    ]);

  const primaryAmount = currentRow?.total ?? 0;
  const expenseCount = currentRow?.count ?? 0;
  const previousAmount = previousRow?.total ?? 0;
  const yearToDateAmount = ytdRow?.total ?? 0;
  const averageExpenseAmount = expenseCount > 0 ? primaryAmount / expenseCount : 0;

  const deltaAmount = primaryAmount - previousAmount;
  let deltaPercent: number | null = null;
  let direction: "up" | "down" | "neutral" = "neutral";
  if (previousAmount !== 0) {
    deltaPercent = (deltaAmount / previousAmount) * 100;
    direction = deltaPercent > 0 ? "up" : deltaPercent < 0 ? "down" : "neutral";
  }

  const topCategoryRaw = categoryRows[0] ?? null;
  const topCategory = topCategoryRaw
    ? {
        id: topCategoryRaw.id,
        name: topCategoryRaw.name,
        amount: topCategoryRaw.amount,
        sharePercent:
          primaryAmount > 0
            ? Math.round((topCategoryRaw.amount / primaryAmount) * 100)
            : 0,
      }
    : null;

  const trend = trendRows.map((row) => ({
    monthKey: row.monthKey,
    monthLabel: toMonthLabel(row.monthKey),
    amount: row.amount,
  }));

  const now = new Date();
  const periodLabel = `${SWEDISH_MONTHS[String(now.getMonth() + 1).padStart(2, "0")]} ${now.getFullYear()}`;

  return {
    periodLabel,
    primaryAmount,
    currency: "SEK",
    comparison: {
      direction,
      percent: deltaPercent !== null ? Math.round(deltaPercent * 10) / 10 : null,
      amount: deltaAmount,
      label: "mot förra månaden",
    },
    yearToDateAmount,
    expenseCount,
    averageExpenseAmount: Math.round(averageExpenseAmount),
    topCategory,
    trend,
    basis: "actual-cost",
    lastUpdatedAt: now.toISOString(),
  };
}

export interface BalanceSummaryResult {
  periodLabel: string;
  revenueYTD: number;
  expensesYTD: number;
  balance: number;
  currency: string;
}

export async function getBalanceSummary(
  userId: number,
): Promise<BalanceSummaryResult> {
  const [revenueRow, expensesRow] = await Promise.all([
    runGet<ScalarRow>(
      `SELECT SUM(price) as total, NULL as count
       FROM invoices
       WHERE userId = ?
         AND DATE(createdDate) >= DATE('now', 'start of year')
         AND DATE(createdDate) <= DATE('now')`,
      [userId],
    ),
    runGet<ScalarRow>(
      `SELECT SUM(price) as total, NULL as count
       FROM expenses
       WHERE userId = ?
         AND DATE(expenseDate) >= DATE('now', 'start of year')
         AND DATE(expenseDate) <= DATE('now')`,
      [userId],
    ),
  ]);

  const revenueYTD = revenueRow?.total ?? 0;
  const expensesYTD = expensesRow?.total ?? 0;
  const now = new Date();

  return {
    periodLabel: `${now.getFullYear()}`,
    revenueYTD,
    expensesYTD,
    balance: revenueYTD - expensesYTD,
    currency: "SEK",
  };
}