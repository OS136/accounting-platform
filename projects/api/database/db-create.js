const fs = require("fs");

try {
  fs.writeFileSync(__dirname + "/countis.db", "");
  fs.writeFileSync(
    __dirname + "/completed-migrations.json",
    JSON.stringify({ migrations: [] }, null, 2),
    "utf-8",
  );
} catch (error) {
  console.error("Error setting up the database:", error);
}

console.log("Database set up successfully!");

process.exit(0);
