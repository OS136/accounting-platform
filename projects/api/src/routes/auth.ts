import express from "express";
import {
  authenticateUser,
  type LoginCredentials,
} from "../services/userService";
import { generateToken } from "../services/jwtService";
import { env } from "../config/environment";

const router = express.Router();

/**
 * POST /auth/login
 * Authenticate user and return JWT token
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password }: LoginCredentials = req.body;

    // Validate request body
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
        error: "MISSING_CREDENTIALS",
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
        error: "INVALID_EMAIL_FORMAT",
      });
    }

    const loginCredentials: LoginCredentials = {
      email: email,
      password: password,
    };
    // Authenticate user
    const authenticatedUser = await authenticateUser(loginCredentials);

    if (!authenticatedUser) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
        error: "INVALID_CREDENTIALS",
      });
    }

    // Generate JWT token
    const token = generateToken(authenticatedUser);

    // Return success response with token and user info
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: authenticatedUser,
        expiresIn: env.JWT_EXPIRATION,
      },
    });

    console.log(`🎉 Successful login for user: ${email}`);
  } catch (error) {
    console.error("❌ Login endpoint error:", error);

    res.status(500).json({
      success: false,
      message: "An error occurred during login",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

/**
 * POST /auth/logout (placeholder for future enhancement)
 * Currently just returns success since JWTs are stateless
 */
router.post("/logout", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Logout successful",
    data: null,
  });
});

export default router;
