import sqlite3 from "sqlite3";
import { env } from "../config/environment";

/**
 * Get database connection
 */
export function getDatabase(): sqlite3.Database {
  return new sqlite3.Database(env.DATABASE_PATH);
}
