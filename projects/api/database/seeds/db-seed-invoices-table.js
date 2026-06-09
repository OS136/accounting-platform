function seedInvoicesTable() {
  return `INSERT OR REPLACE INTO invoices (
      id, userId, productCategoryId, invoiceNumber, price, clientName, clientEmail,
      clientPhone, orgNumber, outgoingVat, createdDate, endingDate, attachmentPath,
      createdAt, updatedAt
    ) VALUES
    (
      1, 1, 1, 'INV-2026-001', 12500.00, 'Nordic Retail AB', 'finance@nordicretail.se',
      '+46701234567', '556123-1234', 25.00, '2026-04-01', '2026-04-30', NULL,
      '2026-04-01 09:00:00', '2026-04-01 09:00:00'
    ),
    (
      2, 1, 2, 'INV-2026-002', 8200.00, 'Greenline Logistics', 'accounts@greenline.eu',
      '+46899887766', '559876-4321', 25.00, '2026-04-02', '2026-05-02', '/files/invoices/inv-2026-002.pdf',
      '2026-04-02 11:00:00', '2026-04-02 11:00:00'
    ),
    (
      3, 2, 3, 'INV-2026-003', 4500.50, 'Studio Meridian', 'billing@meridian.studio',
      '+46707654321', '556222-7788', 12.00, '2026-04-02', '2026-04-25', NULL,
      '2026-04-02 12:00:00', '2026-04-02 12:00:00'
    );
  `;
}

module.exports = {
  seedInvoicesTable,
};
