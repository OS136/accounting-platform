const db = require("./utils").getDb();
const { seedUsersTable } = require("./seeds/db-seed-users-table");
const {
  seedProductCategoriesTable,
} = require("./seeds/db-seed-product-categories-table");
const { seedInvoicesTable } = require("./seeds/db-seed-invoices-table");

// users table
runSeed(seedUsersTable(), "Users");
// product categories table
runSeed(seedProductCategoriesTable(), "Product categories");
// invoices table
runSeed(seedInvoicesTable(), "Invoices");

console.log("✅ Database seeded successfully!");
process.exit(0);

/**
 * Runs a SQL query to seed a table with data
 * @param {string} query - The SQL query to run
 * @param {string} tableName - The name of the table being seeded
 */
function runSeed(query, tableName) {
  try {
    db.exec(query);
    console.log(
      "\x1b[32m%s\x1b[0m",
      `✅ ${tableName} table seeded successfully!`,
    );
  } catch (error) {
    console.error(
      "\x1b[33m%s\x1b[0m",
      `⚠️ Error seeding ${tableName.toLowerCase()} table:`,
      error,
    );
    process.exit(0);
  }
}
