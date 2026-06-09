const { fs, MIGRATIONS_PATH, functionContainsLogic } =
  require("./utils").getUtils();
const { get } = require("http");
const {
  getLatestCompletedMigration,
  removeLatestCompletedMigration,
  getCompletedMigrations,
} = require("./migration-tracking");

function down() {
  console.log("Rolling back database migrations...");

  const migrationFileNames = [...getCompletedMigrations()].reverse();

  // only rollback the last/ latest file

  const latestMigrationFileName = migrationFileNames[0];

  if (latestMigrationFileName) {
    const latestMigrationFile = require(
      `${MIGRATIONS_PATH}/${latestMigrationFileName}`,
    );
    if (
      latestMigrationFile.down &&
      typeof latestMigrationFile.down === "function"
    ) {
      console.log(`Rolling back migration: ${latestMigrationFileName}`);
      if (getLatestCompletedMigration() === latestMigrationFileName) {
        if (!functionContainsLogic(latestMigrationFile.down)) {
          console.log(
            `Skipping rollback for ${latestMigrationFileName} - no logic`,
          );
          return;
        }
        latestMigrationFile.down();
        removeLatestCompletedMigration();
      } else {
        console.log(
          `Skipping rollback for ${latestMigrationFileName} - not the latest completed migration`,
        );
      }
    } else {
      console.warn(
        `Skipping migration ${latestMigrationFileName} - missing down function`,
      );
    }
  } else {
    console.warn(`No migration files found in ${MIGRATIONS_PATH}`);
  }
}

function downPost() {
  console.log("Running post-rollback tasks...");
  const migrationFileNames = [...getCompletedMigrations()].reverse();

  // only rollback the last/ latest file

  const latestMigrationFileName = migrationFileNames[0];
  const latestMigrationFile = require(
    `${MIGRATIONS_PATH}/${latestMigrationFileName}`,
  );

  if (latestMigrationFile) {
    if (
      latestMigrationFile.downPost &&
      typeof latestMigrationFile.downPost === "function"
    ) {
      console.log(
        `Running post-rollback for migration: ${latestMigrationFileName}`,
      );

      if (!functionContainsLogic(latestMigrationFile.downPost)) {
        console.log(
          `Skipping post-rollback for ${latestMigrationFileName} - no logic`,
        );
        return true;
      }

      latestMigrationFile.downPost();

      // if down has logic do not remove the migration yet, skip it
      if (functionContainsLogic(latestMigrationFile.down)) {
        return true;
      }
      removeLatestCompletedMigration();
      return false;
    } else {
      console.warn(
        `Skipping migration ${latestMigrationFileName} - missing downPost function`,
      );
    }
  } else {
    console.warn(`No migration files found in ${MIGRATIONS_PATH}`);
  }
}

// Execute rollback when this file is run directly
if (require.main === module) {
  const migrations = getCompletedMigrations();
  if (migrations.length === 0) {
    console.log("✅ No migrations to rollback - database is up to date!");
    process.exit(0);
  }
  try {
    const continueRollback = downPost();
    console.log("\n--- Running post-rollback tasks ---");
    if (continueRollback === false) {
      console.log(
        "Skipping rollback - no logic in down function, but post-rollback tasks executed successfully.",
      );
      process.exit(0);
    }
    down();
    console.log("\n✅ All rollbacks completed successfully!");
  } catch (error) {
    console.error("❌ Rollback failed:", error);
    process.exit(1);
  }
}

module.exports = { down, downPost };
