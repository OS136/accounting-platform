import express from "express";
import {
  authenticateToken,
  type AuthenticatedRequest,
} from "../middleware/auth";
import { getRevenueSummary, getExpenseSummary, getBalanceSummary } from "../services/dashboardService";

const router = express.Router();

router.use(authenticateToken);

router.get("/revenue-summary", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    const data = await getRevenueSummary(userId);

    return res.status(200).json({
      success: true,
      message: "Revenue summary fetched successfully",
      data,
    });
  } catch (error) {
    console.error("❌ Dashboard revenue summary error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching the revenue summary",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.get("/expense-summary", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User context is missing from authentication token", error: "MISSING_USER_CONTEXT" });
    }
    const data = await getExpenseSummary(userId);
    return res.status(200).json({ success: true, message: "Expense summary fetched successfully", data });
  } catch (error) {
    console.error("❌ Dashboard expense summary error:", error);
    return res.status(500).json({ success: false, message: "An error occurred while fetching the expense summary", error: "INTERNAL_SERVER_ERROR" });
  }
});

router.get("/balance-summary", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User context is missing from authentication token", error: "MISSING_USER_CONTEXT" });
    }
    const data = await getBalanceSummary(userId);
    return res.status(200).json({ success: true, message: "Balance summary fetched successfully", data });
  } catch (error) {
    console.error("❌ Dashboard balance summary error:", error);
    return res.status(500).json({ success: false, message: "An error occurred while fetching the balance summary", error: "INTERNAL_SERVER_ERROR" });
  }
});
export default router;
