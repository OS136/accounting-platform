import { getDatabase } from "../utils/database";

export interface Invoice {
  id: number;
  userId: number;
  productCategoryId: number;
  productCategoryName: string;
  invoiceNumber: string;
  invoiceName: string;
  price: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  orgNumber: string;
  outgoingVat: number;
  createdDate: string;
  endingDate: string;
  attachmentPath: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface ProductCategory {
  id: number;
  name: string;
}

export interface CreateInvoiceInput {
  productCategoryId: number;
  invoiceName: string;
  invoiceNumber: string;
  price: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  orgNumber: string;
  outgoingVat: number;
  createdDate: string;
  endingDate: string;
  attachmentPath?: string | null;
}

export interface UpdateInvoiceInput {
  productCategoryId?: number;
  invoiceName?: string;
  invoiceNumber?: string;
  price?: number;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  orgNumber?: string;
  outgoingVat?: number;
  createdDate?: string;
  endingDate?: string;
  attachmentPath?: string | null;
}

export interface InvoiceFilterInput {
  invoiceName?: string;
  invoiceNumber?: string;
  clientName?: string;
  productCategoryId?: number;
  fromDate?: string;
  toDate?: string;
}

function mapInvoiceSelect(): string {
  return `
    SELECT
      i.id,
      i.userId,
      i.invoiceName,
      i.productCategoryId,
      pc.name AS productCategoryName,
      i.invoiceNumber,
      i.price,
      i.clientName,
      i.clientEmail,
      i.clientPhone,
      i.orgNumber,
      i.outgoingVat,
      i.createdDate,
      i.endingDate,
      i.attachmentPath,
      i.createdAt,
      i.updatedAt
    FROM invoices i
    INNER JOIN product_categories pc ON pc.id = i.productCategoryId
  `;
}

export function getProductCategories(): Promise<ProductCategory[]> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `
      SELECT id, name
      FROM product_categories
      ORDER BY name ASC
    `;

    db.all(query, [], (err: Error | null, rows: ProductCategory[]) => {
      db.close();

      if (err) {
        console.error("❌ Error fetching product categories:", err);
        reject(new Error("Database error occurred"));
        return;
      }

      resolve(rows ?? []);
    });
  });
}

export function findProductCategoryById(
  productCategoryId: number,
): Promise<ProductCategory | null> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `
      SELECT id, name
      FROM product_categories
      WHERE id = ?
    `;

    db.get(
      query,
      [productCategoryId],
      (err: Error | null, row: ProductCategory) => {
        db.close();

        if (err) {
          console.error("❌ Error finding product category:", err);
          reject(new Error("Database error occurred"));
          return;
        }

        resolve(row || null);
      },
    );
  });
}

export function createInvoice(
  userId: number,
  input: CreateInvoiceInput,
): Promise<Invoice> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();

    const insertQuery = `
      INSERT INTO invoices (
        userId,
        productCategoryId,
        invoiceName,
        invoiceNumber,
        price,
        clientName,
        clientEmail,
        clientPhone,
        orgNumber,
        outgoingVat,
        createdDate,
        endingDate,
        attachmentPath
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      userId,
      input.productCategoryId,
      input.invoiceName,
      input.invoiceNumber,
      input.price,
      input.clientName,
      input.clientEmail,
      input.clientPhone,
      input.orgNumber,
      input.outgoingVat,
      input.createdDate,
      input.endingDate,
      input.attachmentPath ?? null,
    ];

    db.run(insertQuery, values, function (err: Error | null) {
      if (err) {
        db.close();
        console.error("❌ Error creating invoice:", err);
        reject(new Error("Failed to create invoice"));
        return;
      }

      const createdInvoiceId = this.lastID;
      const findQuery = `${mapInvoiceSelect()} WHERE i.id = ? AND i.userId = ?`;

      db.get(
        findQuery,
        [createdInvoiceId, userId],
        (findErr: Error | null, row: Invoice) => {
          db.close();

          if (findErr) {
            console.error("❌ Error fetching created invoice:", findErr);
            reject(new Error("Failed to load created invoice"));
            return;
          }

          if (!row) {
            reject(new Error("Created invoice was not found"));
            return;
          }

          resolve(row);
        },
      );
    });
  });
}

export async function getInvoicesByUserId(
  userId: number,
  filters: InvoiceFilterInput = {},
): Promise<Invoice[]> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const conditions: string[] = ["i.userId = ?"];
    const values: Array<string | number> = [userId];

    if (filters.fromDate) {
      conditions.push("DATE(i.createdDate) >= DATE(?)");
      values.push(filters.fromDate);
    }

    if (filters.toDate) {
      conditions.push("DATE(i.createdDate) <= DATE(?)");
      values.push(filters.toDate);
    }
    if (filters.productCategoryId) {
      conditions.push("i.productCategoryId = ?");
      values.push(filters.productCategoryId);
    }
    if (filters.clientName) {
      conditions.push("i.clientName LIKE ?");
      values.push(`%${filters.clientName}%`);
    }
    if (filters.invoiceName) {
      conditions.push("i.invoiceName LIKE ?");
      values.push(`%${filters.invoiceName}%`);
    }
    if (filters.invoiceNumber) {
      conditions.push("i.invoiceNumber LIKE ?");
      values.push(`%${filters.invoiceNumber}%`);
    }

    const query = `
      ${mapInvoiceSelect()}
      WHERE ${conditions.join(" AND ")}
      ORDER BY i.createdDate DESC, i.id DESC
    `;

    db.all(query, values, (err: Error | null, rows: Invoice[]) => {
      db.close();

      if (err) {
        console.error("❌ Error fetching invoices:", err);
        reject(new Error("Database error occurred"));
        return;
      }

      resolve(rows ?? []);
    });
  });
}

export function getInvoiceById(
  userId: number,
  invoiceId: number,
): Promise<Invoice | null> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `${mapInvoiceSelect()} WHERE i.id = ? AND i.userId = ?`;

    db.get(query, [invoiceId, userId], (err: Error | null, row: Invoice) => {
      db.close();

      if (err) {
        console.error("❌ Error fetching invoice by ID:", err);
        reject(new Error("Database error occurred"));
        return;
      }

      resolve(row || null);
    });
  });
}

export function updateInvoice(
  userId: number,
  invoiceId: number,
  input: UpdateInvoiceInput,
): Promise<Invoice | null> {
  const updates: string[] = [];
  const values: Array<string | number | null> = [];

  if (input.productCategoryId !== undefined) {
    updates.push("productCategoryId = ?");
    values.push(input.productCategoryId);
  }

  if (input.invoiceNumber !== undefined) {
    updates.push("invoiceNumber = ?");
    values.push(input.invoiceNumber);
  }

  if (input.price !== undefined) {
    updates.push("price = ?");
    values.push(input.price);
  }

  if (input.clientName !== undefined) {
    updates.push("clientName = ?");
    values.push(input.clientName);
  }

  if (input.clientEmail !== undefined) {
    updates.push("clientEmail = ?");
    values.push(input.clientEmail);
  }

  if (input.clientPhone !== undefined) {
    updates.push("clientPhone = ?");
    values.push(input.clientPhone);
  }

  if (input.orgNumber !== undefined) {
    updates.push("orgNumber = ?");
    values.push(input.orgNumber);
  }

  if (input.outgoingVat !== undefined) {
    updates.push("outgoingVat = ?");
    values.push(input.outgoingVat);
  }

  if (input.createdDate !== undefined) {
    updates.push("createdDate = ?");
    values.push(input.createdDate);
  }

  if (input.endingDate !== undefined) {
    updates.push("endingDate = ?");
    values.push(input.endingDate);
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
      UPDATE invoices
      SET ${updates.join(", ")}, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ? AND userId = ?
    `;

    values.push(invoiceId, userId);

    db.run(query, values, function (err: Error | null) {
      if (err) {
        db.close();
        console.error("❌ Error updating invoice:", err);
        reject(new Error("Failed to update invoice"));
        return;
      }

      if (this.changes === 0) {
        db.close();
        resolve(null);
        return;
      }

      const findQuery = `${mapInvoiceSelect()} WHERE i.id = ? AND i.userId = ?`;
      db.get(
        findQuery,
        [invoiceId, userId],
        (findErr: Error | null, row: Invoice) => {
          db.close();

          if (findErr) {
            console.error("❌ Error fetching updated invoice:", findErr);
            reject(new Error("Failed to load updated invoice"));
            return;
          }

          resolve(row || null);
        },
      );
    });
  });
}

export function deleteInvoice(
  userId: number,
  invoiceId: number,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    const query = `DELETE FROM invoices WHERE id = ? AND userId = ?`;

    db.run(query, [invoiceId, userId], function (err: Error | null) {
      db.close();

      if (err) {
        console.error("❌ Error deleting invoice:", err);
        reject(new Error("Failed to delete invoice"));
        return;
      }

      resolve(this.changes > 0);
    });
  });
}
