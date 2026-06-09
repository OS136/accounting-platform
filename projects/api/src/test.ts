import { DatabaseConnection } from "./database/connection";

// Simple test to verify better-sqlite3 installation
console.log("Testing better-sqlite3 installation...");

try {
  const db = DatabaseConnection.getInstance();

  // Test basic functionality
  const info = db.prepare("SELECT sqlite_version() AS version").get() as {
    version: string;
  };
  console.log("✅ SQLite version:", info.version);

  // Test basic table creation
  db.exec(`
    CREATE TABLE IF NOT EXISTS test_table (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL
    )
  `);
  console.log("✅ Table creation successful");

  // Clean up test table
  db.exec("DROP TABLE IF EXISTS test_table");
  console.log("✅ better-sqlite3 installation verified!");

  DatabaseConnection.close();
} catch (error) {
  console.error("❌ Error testing better-sqlite3:", error);
}
