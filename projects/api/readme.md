# API Database Management

This API uses SQLite with `better-sqlite3` for database operations and includes a custom migration system for managing database schema changes.

## 🗄️ Database Commands

### Database Creation & Deletion

```bash
# Create the database
npm run create:db

# Drop/delete the database
npm run drop:db
```

### Migration Commands

```bash
# Create a new migration file
npm run create:migration

# Run all pending migrations
npm run migrate

# Rollback the last migration
npm run migrate:rollback
```

## 📋 How Migrations Work

The migration system automatically manages database schema changes in a controlled, versioned way:

1. **Migration Files** - Stored in `database/migrations/` with timestamp prefixes (e.g., `20260220145429_create_users_table.js`)

2. **Four Key Functions** per migration:
   - `up()` - Schema changes (CREATE TABLE, ALTER TABLE, etc.)
   - `upPost()` - Data manipulation after schema changes
   - `down()` - Rollback schema changes (DROP TABLE, etc.)
   - `downPost()` - Data cleanup after rollback

3. **Migration Tracking** - The system tracks completed migrations in `completed-migrations.json` to avoid running the same migration twice

4. **Execution Order**:
   - **Forward**: All `up()` functions run first, then all `upPost()` functions
   - **Rollback**: All `downPost()` functions run first, then all `down()` functions

## 🔧 What happens when you run migrations?

**`npm run migrate`**:

- Reads all `.js` files in `migrations/` folder
- Runs `up()` functions in order (schema changes)
- Then runs `upPost()` functions (data changes)
- Updates `completed-migrations.json` with completed migration names

**`npm run migrate:rollback`**:

- Finds the most recent migration
- Runs `downPost()` first (data cleanup)
- Then runs `down()` (schema rollback)
- Removes migration from `completed-migrations.json`

## 💾 completed-migrations.json

This file tracks which migrations have been successfully applied to prevent:

- Running the same migration multiple times
- Data corruption from duplicate schema changes
- Migration conflicts between environments

**Example content:**

```json
{
  "completed": [
    "20260220145429_create_users_table.js",
    "20260221103022_add_user_indexes.js"
  ]
}
```

## 🐛 Debugging Migrations

Use VS Code's built-in debugger with the provided launch configurations:

- **"Debug Migrations - NPM Script"** - Debug migration runs
- **"Debug Migration Rollback - NPM Script"** - Debug rollbacks

Set breakpoints in your migration files and step through the execution for troubleshooting!

---
