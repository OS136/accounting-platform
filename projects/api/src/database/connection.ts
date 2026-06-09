import Database from "better-sqlite3";
import path from "path";
import { env } from "../config/environment";

export class DatabaseConnection {
  private static instance: Database.Database;

  static getInstance(): Database.Database {
    if (!this.instance) {
      const dbPath = env.DATABASE_PATH;
      this.instance = new Database(dbPath);

      // Basic SQLite optimizations
      this.instance.pragma("journal_mode = WAL");
      this.instance.pragma("foreign_keys = ON");

      console.log("📊 Database connected:", dbPath);
    }
    return this.instance;
  }

  static close(): void {
    if (this.instance) {
      this.instance.close();
      console.log("🔒 Database connection closed");
    }
  }
}
