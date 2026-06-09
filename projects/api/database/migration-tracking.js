const { fs } = require("./utils").getUtils();
const completedMigrationsJSON = fs.existsSync(
  __dirname + "/completed-migrations.json",
)
  ? JSON.parse(
      fs.readFileSync(__dirname + "/completed-migrations.json", "utf-8"),
    )
  : { migrations: [] };
const completedMigrations = completedMigrationsJSON.migrations || [];

function markMigrationCompleted(migrationName) {
  if (!completedMigrations.includes(migrationName)) {
    completedMigrations.push(migrationName);
    fs.writeFileSync(
      __dirname + "/completed-migrations.json",
      JSON.stringify({ migrations: completedMigrations }, null, 2),
      "utf-8",
    );
  } else {
    // replace it
    const index = completedMigrations.indexOf(migrationName);
    completedMigrations[index] = migrationName;
    fs.writeFileSync(
      __dirname + "/completed-migrations.json",
      JSON.stringify({ migrations: completedMigrations }, null, 2),
      "utf-8",
    );
  }
}

function removeLatestCompletedMigration() {
  completedMigrations.pop();
  fs.writeFileSync(
    __dirname + "/completed-migrations.json",
    JSON.stringify({ migrations: completedMigrations }, null, 2),
    "utf-8",
  );
}

function getLatestCompletedMigration() {
  return completedMigrations[completedMigrations.length - 1];
}

function getCompletedMigrations() {
  return completedMigrations;
}

module.exports = {
  markMigrationCompleted,
  removeLatestCompletedMigration,
  getLatestCompletedMigration,
  getCompletedMigrations,
};
