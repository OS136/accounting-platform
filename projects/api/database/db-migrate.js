const { fs, MIGRATIONS_PATH, functionContainsLogic } =
  require("./utils").getUtils();
const {
  markMigrationCompleted,
  getCompletedMigrations,
} = require("./migration-tracking");

function up() {
  console.log("Running database migrations...");

  const migrationFiles = fs
    .readdirSync(MIGRATIONS_PATH)
    .filter((file) => file.endsWith(".js"));

  migrationFiles.forEach((file) => {
    const migrationFile = require(`${MIGRATIONS_PATH}/${file}`);

    if (migrationFile.up && typeof migrationFile.up === "function") {
      console.log(`Running migration: ${file}`);
      if (!getCompletedMigrations().includes(file)) {
        // check if up function contains anything, if not skip it,
        if (!functionContainsLogic(migrationFile.up)) {
          console.log(`Skipping migration for ${file} - no logic`);
          return;
        }
        migrationFile.up();
        markMigrationCompleted(file);
      } else {
        console.log(`Skipping migration for ${file} - already completed`);
      }
    } else {
      console.warn(`Skipping migration ${file} - missing up function`);
    }
  });
}

function upPost() {
  console.log("Running post-migration tasks...");
  const migrationFiles = fs
    .readdirSync(MIGRATIONS_PATH)
    .filter((file) => file.endsWith(".js"));

  migrationFiles.forEach((file) => {
    const migrateFile = require(`${MIGRATIONS_PATH}/${file}`);

    if (migrateFile.upPost && typeof migrateFile.upPost === "function") {
      console.log(`Running migration: ${file}`);
      if (!getCompletedMigrations().includes(file)) {
        if (!functionContainsLogic(migrateFile.upPost)) {
          console.log(`Skipping post-migration for ${file} - no logic`);
          return;
        }
        migrateFile.upPost();
        markMigrationCompleted(file);
      } else {
        console.log(`Skipping post-migration for ${file} - already completed`);
      }
    } else {
      console.warn(`Skipping migration ${file} - missing upPost function`);
    }
  });
}

// Execute migrations when this file is run directly
if (require.main === module) {
  try {
    up();
    console.log("\n--- Running post-migration tasks ---");
    upPost();
    console.log("\n✅ All migrations completed successfully!");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
}

module.exports = { up, upPost };
