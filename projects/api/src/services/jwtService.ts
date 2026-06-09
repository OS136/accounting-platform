import jwt from "jsonwebtoken";
import { env } from "../config/environment";

/**
 * JWT Payload interface - defines what data we store in tokens
 */
export interface JWTPayload {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  issuedAt?: number; 
  expiresAt?: number;
}

/**
 * Generate a JWT token for a user
 * @param user - User data to include in token
 * @returns string - The JWT token
 */
export function generateToken(user: {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
}): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
  };

  try {
    // Use any cast to bypass TypeScript strict checking for JWT expiration
    const token = jwt.sign(payload, env.JWT_SECRET as string, {
      expiresIn: env.JWT_EXPIRATION as any,
      algorithm: "HS256",
    });

    console.log(`🎫 JWT token generated for user: ${user.email}`);
    return token;
  } catch (error) {
    console.error("❌ Error generating JWT token:", error);
    throw new Error("Failed to generate authentication token");
  }
}

/**
 * Verify a JWT token and return its payload
 * @param token - JWT token to verify
 * @returns JWTPayload - Decoded and validated JWT payload
 */
export function verifyToken(token: string): JWTPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET as string, {
      algorithms: ["HS256"],
    }) as JWTPayload;

    return decoded;
  } catch (error) {
    console.error("❌ Error verifying JWT token:", error);
    throw new Error("Failed to verify authentication token");
  }
}

