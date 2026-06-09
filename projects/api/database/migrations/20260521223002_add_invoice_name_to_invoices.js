const { db } = require("../utils").getUtils();
/**
 * Migration: add_invoice_name_to_invoices
 * Created at: 20260521223002
 */

/**
  Here, we only do CREATE and ALTER TABLE statements,
  and that we should not do any data manipulation here, as this is only for schema changes.
  Any data manipulation should be done in the upPost function, which will run after all migrations have been applied.
*/
function up() {
  const stmt = `
    ALTER TABLE invoices
    ADD COLUMN invoiceName TEXT NOT NULL DEFAULT '';

    UPDATE invoices
    SET invoiceName = invoiceNumber
    WHERE invoiceName = '';
  `;

  db.exec(stmt);
}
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
function upPost() {}

/**
  Here, we only do DELETE and UPDATES data manipulation, and that we should not do any schema changes here,
  as this is only for data manipulation after the schema has been rolled back.
  Any schema changes should be done in the down function, which will run before any data manipulation.
*/
function downPost() {}

module.exports = { up, down, upPost, downPost };
