const { db } = require("../utils").getUtils();

/**
  Here, we only do CREATE and ALTER TABLE statements,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the upPost function, which will run after all migrations have been applied.
*/
function up() {
  const stmt = `
    CREATE TABLE IF NOT EXISTS product_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE

    );

    CREATE INDEX IF NOT EXISTS idx_product_categories_name ON product_categories(name);
  `;

  try {
    db.exec(stmt);
    console.log("✅ Product categories table created successfully!");
  } catch (err) {
    console.error("Error creating product categories table:", err);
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
    DROP TABLE IF EXISTS product_categories;
  `;

  try {
    db.exec(stmt);
    console.log("✅ Product categories table dropped successfully!");
  } catch (err) {
    console.error("Error dropping product categories table:", err);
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
