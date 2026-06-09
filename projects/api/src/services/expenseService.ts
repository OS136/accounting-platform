import { getDatabase } from "../utils/database";

export interface Expense {
  id: number;
  userId: number;
  productCategoryId: number;
  productCategoryName: string;
  expenseName: string;
  expenseNumber: string;
  supplierName: string;
  price: number;
  incomingVat: number;
  expenseDate: string;
  attachmentPath: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateExpenseInput {
  productCategoryId: number;
  expenseName: string;
  expenseNumber: string;
  supplierName: string;
  price: number;
  incomingVat: number;
  expenseDate: string;
  attachmentPath?: string | null;
}

export interface UpdateExpenseInput {
  productCategoryId?: number;
  expenseName?: string;
  expenseNumber?: string;
  supplierName?: string;
  price?: number;
  incomingVat?: number;
  expenseDate?: string;
  attachmentPath?: string | null;
}

export interface ExpenseFilterInput {
  expenseName?: string;
  expenseNumber?: string;
  supplierName?: string;
  productCategoryId?: number;
  fromDate?: string;
  toDate?: string;
}

function mapExpenseSelect(): string {
  return `
    SELECT
      e.id,
      e.userId,
      e.expenseName,
      e.productCategoryId,
      pc.name AS productCategoryName,
      e.expenseNumber,
      e.supplierName,
      e.price,
      e.incomingVat,
      e.expenseDate,
      e.attachmentPath,
      e.createdAt,
      e.updatedAt
    FROM expenses e
    INNER JOIN product_categories pc ON pc.id = e.productCategoryId
  `;
}

export function createExpense(
  userId: number,
  input: CreateExpenseInput,
): Promise<Expense> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();

    const insertQuery = `
      INSERT INTO expenses (
        userId,
        productCategoryId,
        expenseName,
        expenseNumber,
        supplierName,
        price,
        incomingVat,
        expenseDate,
        attachmentPath
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      userId,
      input.productCategoryId,
      input.expenseName,
      input.expenseNumber,
      input.supplierName,
      input.price,
      input.incomingVat,
      input.expenseDate,
      input.attachmentPath ?? null,
    ];

    db.run(insertQuery, values, function (err: Error | null) {
      if (err) {
        db.close();
        console.error("❌ Error creating expense:", err);
        reject(new Error("Failed to create expense"));
        return;
      }

      const createdExpenseId = this.lastID;
      const findQuery = `${mapExpenseSelect()} WHERE e.id = ? AND e.userId = ?`;

      db.get(
        findQuery,
        [createdExpenseId, userId],
        (findErr: Error | null, row: Expense) => {
          db.close();

          if (findErr) {
            console.error("❌ Error fetching created expense:", findErr);
            reject(new Error("Failed to load created expense"));
            return;
          }

          if (!row) {
            reject(new Error("Created expense was not found"));
            return;
          }

          resolve(row);
        },
      );
    });
  });
}

export async function getExpensesByUserId(
  userId: number,
  filters: ExpenseFilterInput = {},
): Promise<Expense[]> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const conditions: string[] = ["e.userId = ?"];
    const values: Array<string | number> = [userId];

    if (filters.fromDate) {
      conditions.push("DATE(e.expenseDate) >= DATE(?)");
      values.push(filters.fromDate);
    }

    if (filters.toDate) {
      conditions.push("DATE(e.expenseDate) <= DATE(?)");
      values.push(filters.toDate);
    }

    if (filters.productCategoryId) {
      conditions.push("e.productCategoryId = ?");
      values.push(filters.productCategoryId);
    }

    if (filters.supplierName) {
      conditions.push("e.supplierName LIKE ?");
      values.push(`%${filters.supplierName}%`);
    }

    if (filters.expenseName) {
      conditions.push("e.expenseName LIKE ?");
      values.push(`%${filters.expenseName}%`);
    }

    if (filters.expenseNumber) {
      conditions.push("e.expenseNumber LIKE ?");
      values.push(`%${filters.expenseNumber}%`);
    }

    const query = `
      ${mapExpenseSelect()}
      WHERE ${conditions.join(" AND ")}
      ORDER BY e.expenseDate DESC, e.id DESC
    `;

    db.all(query, values, (err: Error | null, rows: Expense[]) => {
      db.close();

      if (err) {
        console.error("❌ Error fetching expenses:", err);
        reject(new Error("Database error occurred"));
        return;
      }

      resolve(rows ?? []);
    });
  });
}

export function getExpenseById(
  userId: number,
  expenseId: number,
): Promise<Expense | null> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `${mapExpenseSelect()} WHERE e.id = ? AND e.userId = ?`;

    db.get(query, [expenseId, userId], (err: Error | null, row: Expense) => {
      db.close();

      if (err) {
        console.error("❌ Error fetching expense by ID:", err);
        reject(new Error("Database error occurred"));
        return;
      }

      resolve(row || null);
    });
  });
}

export function updateExpense(
  userId: number,
  expenseId: number,
  input: UpdateExpenseInput,
): Promise<Expense | null> {
  const updates: string[] = [];
  const values: Array<string | number | null> = [];

  if (input.productCategoryId !== undefined) {
    updates.push("productCategoryId = ?");
    values.push(input.productCategoryId);
  }

  if (input.expenseName !== undefined) {
    updates.push("expenseName = ?");
    values.push(input.expenseName);
  }

  if (input.expenseNumber !== undefined) {
    updates.push("expenseNumber = ?");
    values.push(input.expenseNumber);
  }

  if (input.supplierName !== undefined) {
    updates.push("supplierName = ?");
    values.push(input.supplierName);
  }

  if (input.price !== undefined) {
    updates.push("price = ?");
    values.push(input.price);
  }

  if (input.incomingVat !== undefined) {
    updates.push("incomingVat = ?");
    values.push(input.incomingVat);
  }

  if (input.expenseDate !== undefined) {
    updates.push("expenseDate = ?");
    values.push(input.expenseDate);
  }

  if (input.attachmentPath !== undefined) {
    updates.push("attachmentPath = ?");
    values.push(input.attachmentPath);
  }

  if (updates.length === 0) {
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `
      UPDATE expenses
      SET ${updates.join(", ")}, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ? AND userId = ?
    `;

    values.push(expenseId, userId);

    db.run(query, values, function (err: Error | null) {
      if (err) {
        db.close();
        console.error("❌ Error updating expense:", err);
        reject(new Error("Failed to update expense"));
        return;
      }

      if (this.changes === 0) {
        db.close();
        resolve(null);
        return;
      }

      const findQuery = `${mapExpenseSelect()} WHERE e.id = ? AND e.userId = ?`;
      db.get(
        findQuery,
        [expenseId, userId],
        (findErr: Error | null, row: Expense) => {
          db.close();

          if (findErr) {
            console.error("❌ Error fetching updated expense:", findErr);
            reject(new Error("Failed to load updated expense"));
            return;
          }

          resolve(row || null);
        },
      );
    });
  });
}

export function deleteExpense(
  userId: number,
  expenseId: number,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `DELETE FROM expenses WHERE id = ? AND userId = ?`;

    db.run(query, [expenseId, userId], function (err: Error | null) {
      db.close();

      if (err) {
        console.error("❌ Error deleting expense:", err);
        reject(new Error("Failed to delete expense"));
        return;
      }

      resolve(this.changes > 0);
    });
  });
}
