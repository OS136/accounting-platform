const { fs, MIGRATIONS_PATH } = require("./utils").getUtils();
const path = require("path");

const today = new Date()
  .toISOString()
  .replace(/[-:T.]/g, "")
  .slice(0, 14);

const fileNameFromArgs = process.argv[2]; // Expecting --name=your_migration_name

if (!fileNameFromArgs) {
  // make the file name in red color in the console log
  console.error(
    "Error: Migration name is required after migrate command with a space after. Use your_migration_name",
  );
  process.exit(1);
}

// if file name already exists, throw an error, check the name after date, not the whole name, as the date will be different for each migration
const existingMigrationFiles = fs
  .readdirSync(MIGRATIONS_PATH)
  .filter((file) => file.endsWith(".js"));

const migrationNameExists = existingMigrationFiles.some((file) =>
  file.includes(`_${fileNameFromArgs}.js`),
);

if (migrationNameExists) {
  console.error(
    `Error: Migration with the name "\x1b[31m${fileNameFromArgs}\x1b[0m" already exists. Please choose a different name.`,
  );
  process.exit(1);
}

try {
  const migrationPathFile = path.join(
    MIGRATIONS_PATH,
    `${today}_${fileNameFromArgs}.js`,
  );

  const template = `
const { db } = require("../utils").getUtils();
/**
 * Migration: ${fileNameFromArgs}
 * Created at: ${today}
*/

/**
  Here, we only do CREATE and ALTER TABLE statements,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the upPost function, which will run after all migrations have been applied.
*/
function up() {}

/**
  Here, we only do DROP ,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the downPost function, which will run after all migrations have been rolled back.
*/
function down() {}

/**
  Here, we only do INSERTS and UPDATES, and that we should not do any schema changes here,
  as this is only for data manipulation after the schema has been updated.
  Any schema changes should be done in the up function, which will run before any data manipulation.
*/
function upPost() {
}

/**
  Here, we only do DELETE and UPDATES data manipulation, and that we should not do any schema changes here,
  as this is only for data manipulation after the schema has been rolled back.
  Any schema changes should be done in the down function, which will run before any data manipulation.
*/
function downPost() {}

module.exports = { up, down, upPost, downPost };
`;

  fs.writeFileSync(migrationPathFile, template);
} catch (error) {
  console.error("Error creating migration:", error);
  process.exit(1);
}
// add green color to the fileNameFromArgs text in the console log
console.log(
  `✅ Migration \x1b[32m${fileNameFromArgs}\x1b[0m created successfully!`,
);
