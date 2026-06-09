const fs = require("fs");
const { MIGRATIONS_PATH, DATABASE_PATH } = require("./paths");

/**
 * @typedef {import('better-sqlite3').Database} SQLiteDatabase
 */

const Database = require("better-sqlite3");

/** @type {SQLiteDatabase} */
const db = new Database(DATABASE_PATH);

/**
 * Returns an object containing the following utilities:
 * - db: a reference to the SQLite database connection
 * - fs: the Node.js file system module
 * - MIGRATIONS_PATH: the path to the migrations directory
 * - DATABASE_PATH: the path to the database file
 */
function getUtils() {
  return {
    db,
    fs,
    MIGRATIONS_PATH,
    DATABASE_PATH,
    functionContainsLogic,
  };
}

function functionContainsLogic(func) {
  const funcString = func.toString();
  const body = funcString
    .substring(funcString.indexOf("{") + 1, funcString.lastIndexOf("}"))
    .trim();
  return body.length > 0;
}

function getDb() {
  return db;
}

module.exports = { getUtils, getDb, functionContainsLogic };
