import { getDatabase } from "../utils/database";
import { comparePassword } from "../utils/password";

/**
 * User interface - matches your database structure
 */
export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  createdAt: string;
  updatedAt: string | null;
}

/**
 * User data without password (safe to return to client)
 */
export interface SafeUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
  updatedAt: string | null;
}

/**
 * Login credentials interface
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Find a user by email address
 * @param email - User's email address
 * @returns Promise<User | null> - User if found, null if not found
 */
export function findUserByEmail(email: string): Promise<User | null> {
  return new Promise((resolve, reject) => {
    const db = getDatabase();

    const query = `
      SELECT id, firstName, lastName, email, password, createdAt, updatedAt 
      FROM users 
      WHERE email = ? COLLATE NOCASE
    `;

    db.get(query, [email], (err: any, row: User) => {
      if (err) {
        console.error("❌ Error finding user by email:", err);
        reject(new Error("Database error occurred"));
        return;
      }

      if (row) {
        console.log(`👤 User found: ${email}`);
        resolve(row);
      } else {
        console.log(`🔍 User not found: ${email}`);
        resolve(null);
      }

      db.close();
    });
  });
}

/**
 * Authenticate user with email and password
 * @param credentials - Login credentials
 * @returns Promise<SafeUser | null> - Authenticated user (without password) or null
 */
export async function authenticateUser(
  credentials: LoginCredentials,
): Promise<SafeUser | null> {
  try {
    // Find user by email
    const user = await findUserByEmail(credentials.email);

    if (!user) {
      console.log(
        `🚫 Authentication failed: User not found for ${credentials.email}`,
      );
      return null;
    }

    // Compare provided password with stored hash
    const isPasswordValid = await comparePassword(
      credentials.password,
      user.password,
    );

    if (!isPasswordValid) {
      console.log(
        `🚫 Authentication failed: Invalid password for ${credentials.email}`,
      );
      return null;
    }

    // Authentication successful - return user without password
    console.log(`✅ Authentication successful for ${credentials.email}`);

    const safeUser: SafeUser = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return safeUser;
  } catch (error) {
    console.error("❌ Authentication error:", error);
    throw new Error("Authentication failed");
  }
}

/**
 * Find user by ID (useful for token validation)
 * @param userId - User's ID
 * @returns Promise<SafeUser | null> - User if found (without password), null if not found
 */
