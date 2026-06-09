function seedProductCategoriesTable() {
  return `INSERT OR REPLACE INTO product_categories (id, name) VALUES
    (1, 'Service'),
    (2, 'General'),
    (3, 'Home'),
    (4, 'Office'),
    (5, 'Other');
  `;
}

module.exports = {
  seedProductCategoriesTable,
};
