const { fs } = require("./utils").getUtils();

try {
  fs.unlinkSync(__dirname + "/countis.db");
  fs.unlinkSync(__dirname + "/completed-migrations.json");
} catch (error) {
  console.error("Error deleting the database:", error);
}

console.log("Database deleted successfully!");

process.exit(0);
