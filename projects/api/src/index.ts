import express from "express";
import cors from "cors";
import "dotenv/config";
import { env } from "./config/environment";
import authRoutes from "./routes/auth";
import invoicesRoutes from "./routes/invoices";
import expensesRoutes from "./routes/expenses";
import dashboardRoutes from "./routes/dashboard";
import path from "path";

const app = express();
app.use(cors());
const PORT = env.PORT;
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint - API welcome page
app.get("/", (req, res) => {
  res.json({
    name: "Countis API",
    version: "1.0.0",
    status: "running",
    endpoints: {
      auth: {
        login: "POST /auth/login",
        logout: "POST /auth/logout",
      },
      invoices: {
        categories: "GET /invoices/categories",
        list: "GET /invoices",
        create: "POST /invoices",
        getById: "GET /invoices/:id",
        update: "PUT /invoices/:id",
        delete: "DELETE /invoices/:id",
      },
      expenses: {
        list: "GET /expenses",
        create: "POST /expenses",
        getById: "GET /expenses/:id",
        update: "PUT /expenses/:id",
        delete: "DELETE /expenses/:id",
      },
      utility: {
        health: "GET /health",
      },
    },
    documentation:
      "Welcome to the Countis API! Use the endpoints above to interact with the system.",
    timestamp: new Date().toISOString(),
  });
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    message: "Express server is running",
  });
});

// Auth routes
app.use("/auth", authRoutes);
app.use("/invoices", invoicesRoutes);
app.use("/expenses", expensesRoutes);
app.use("/dashboard", dashboardRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Express server running on http://localhost:${PORT}`);
  console.log(`🔧 Environment: ${env.NODE_ENV || "development"}`);
  console.log(`🗝️ JWT Secret: ${env.JWT_SECRET ? "Set" : "Not Set"}`);
  console.log(`🔐 Auth endpoints available at: http://localhost:${PORT}/auth`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("🛑 SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("🛑 SIGINT received, shutting down gracefully");
  process.exit(0);
});
