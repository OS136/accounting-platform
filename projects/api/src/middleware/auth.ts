import { NextFunction, Request, Response } from "express";
import { verifyToken, type JWTPayload } from "../services/jwtService";

export interface AuthenticatedRequest extends Request {
  user?: JWTPayload;
}

export function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Authorization token is required",
      error: "MISSING_AUTH_TOKEN",
    });
    return;
  }

  const token = authHeader.replace("Bearer ", "").trim();

  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (error) {
    console.error("❌ Token verification failed:", error);
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
      error: "INVALID_AUTH_TOKEN",
    });
  }
}
