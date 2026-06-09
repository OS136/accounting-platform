const { db } = require("../utils").getUtils();

/**
  Here, we only do CREATE and ALTER TABLE statements,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the upPost function, which will run after all migrations have been applied.
*/
function up() {
  const stmt = `
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      productCategoryId INTEGER NOT NULL,
      invoiceNumber TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      clientName TEXT NOT NULL,
      clientEmail TEXT NOT NULL,
      clientPhone TEXT NOT NULL,
      orgNumber TEXT NOT NULL,
      outgoingVat REAL NOT NULL CHECK (outgoingVat >= 0 AND outgoingVat <= 100),
      createdDate TIMESTAMP NOT NULL,
      endingDate TIMESTAMP NOT NULL,
      attachmentPath TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT NULL,
      FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(productCategoryId) REFERENCES product_categories(id) ON DELETE RESTRICT,
      UNIQUE(userId, invoiceNumber)
    );

    CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON invoices(userId);
    CREATE INDEX IF NOT EXISTS idx_invoices_product_category_id ON invoices(productCategoryId);
    CREATE INDEX IF NOT EXISTS idx_invoices_created_date ON invoices(createdDate);
  `;

  try {
    db.exec(stmt);
    console.log("✅ Invoices table created successfully!");
  } catch (err) {
    console.error("Error creating invoices table:", err);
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
    DROP TABLE IF EXISTS invoices;
  `;

  try {
    db.exec(stmt);
    console.log("✅ Invoices table dropped successfully!");
  } catch (err) {
    console.error("Error dropping invoices table:", err);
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
