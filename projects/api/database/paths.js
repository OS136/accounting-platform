const path = require("path");

const MIGRATIONS_PATH = path.join(__dirname, "migrations");
const DATABASE_PATH = path.join(__dirname, "countis.db");

module.exports = { MIGRATIONS_PATH, DATABASE_PATH };
