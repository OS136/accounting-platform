const bcrypt = require("bcryptjs");

function seedUsersTable() {
  // Hash all passwords with bcrypt (12 salt rounds)
  const hashedPassword123 = bcrypt.hashSync("password123", 12);

  return `INSERT OR REPLACE INTO users (id, firstName, lastName, email, password, createdAt, updatedAt) VALUES
    (1, 'John', 'Doe', 'john.doe@example.com', '${hashedPassword123}', '2023-08-01 10:00:00', '2023-08-01 10:00:00'),
    (2, 'Jane', 'Doe', 'jane.doe@example.com', '${hashedPassword123}', '2023-08-01 10:00:00', '2023-08-01 10:00:00'),
    (3, 'Alice', 'Smith', 'alice.smith@example.com', '${hashedPassword123}', '2023-08-01 10:00:00', '2023-08-01 10:00:00'),
    (4, 'Bob', 'Johnson', 'bob.johnson@example.com', '${hashedPassword123}', '2023-08-01 10:00:00', '2023-08-01 10:00:00');
    `;
}
module.exports = {
  seedUsersTable,
};
