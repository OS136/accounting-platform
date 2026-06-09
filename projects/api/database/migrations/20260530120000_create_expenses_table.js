const { db } = require("../utils").getUtils();

/**
 * Migration: create_expenses_table
 * Created at: 20260530120000
 */

/**
  Here, we only do CREATE and ALTER TABLE statements,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the upPost function, which will run after all migrations have been applied.
*/
function up() {
  const stmt = `
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      productCategoryId INTEGER NOT NULL,
      expenseName TEXT NOT NULL,
      expenseNumber TEXT NOT NULL,
      supplierName TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      incomingVat REAL NOT NULL CHECK (incomingVat >= 0 AND incomingVat <= 100),
      expenseDate TIMESTAMP NOT NULL,
      attachmentPath TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT NULL,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(productCategoryId) REFERENCES product_categories(id) ON DELETE RESTRICT,
      UNIQUE(userId, expenseNumber)
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON expenses(userId);
    CREATE INDEX IF NOT EXISTS idx_expenses_product_category_id ON expenses(productCategoryId);
    CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expenseDate);
  `;

  try {
    db.exec(stmt);
    console.log("✅ Expenses table created successfully!");
  } catch (err) {
    console.error("Error creating expenses table:", err);
    throw err;
  }
}

/**
  Here, we only do INSERTS and UPDATES, and that we should not do any schema changes here,
  as this is only for data manipulation after the schema has been updated.
  Any schema changes should be done in the up function, which will run before any data manipulation.
*/
function upPost() {}

/**
  Here, we only do DROP and ALTER TABLE statements,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the downPost function, which will run after all migrations have been rolled back.
*/
function down() {
  const stmt = `
    DROP TABLE IF EXISTS expenses;
  `;

  try {
    db.exec(stmt);
    console.log("✅ Expenses table dropped successfully!");
  } catch (err) {
    console.error("Error dropping expenses table:", err);
    throw err;
  }
}

/**
  Here, we only do data manipulation, and that we should not do any schema changes here,
  as this is only for data manipulation after the schema has been rolled back.
  Any schema changes should be done in the down function, which will run before any data manipulation.
*/
function downPost() {}

module.exports = { up, upPost, down, downPost };
