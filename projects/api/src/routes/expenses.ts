import express from "express";
import {
  authenticateToken,
  type AuthenticatedRequest,
} from "../middleware/auth";
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpensesByUserId,
  updateExpense,
  type CreateExpenseInput,
  type UpdateExpenseInput,
  type ExpenseFilterInput,
} from "../services/expenseService";
import { findProductCategoryById } from "../services/invoiceService";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = express.Router();
const uploadsDir = path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|pdf/;
    const ok = allowed.test(path.extname(file.originalname).toLowerCase());
    cb(null, ok);
  },
});

function isValidDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

function validateCreatePayload(
  payload: Partial<CreateExpenseInput>,
): string | null {
  const requiredFields: Array<keyof CreateExpenseInput> = [
    "productCategoryId",
    "expenseName",
    "expenseNumber",
    "supplierName",
    "price",
    "incomingVat",
    "expenseDate",
  ];

  for (const field of requiredFields) {
    if (
      payload[field] === undefined ||
      payload[field] === null ||
      payload[field] === ""
    ) {
      return `Missing required field: ${field}`;
    }
  }

  const price = Number(payload.price);
  if (Number.isNaN(price) || price < 0) {
    return "Price must be a non-negative number";
  }

  const incomingVat = Number(payload.incomingVat);
  if (Number.isNaN(incomingVat) || incomingVat < 0 || incomingVat > 100) {
    return "Incoming VAT must be a number between 0 and 100";
  }

  if (!isValidDate(String(payload.expenseDate))) {
    return "Expense date is invalid";
  }

  return null;
}

function validateUpdatePayload(payload: UpdateExpenseInput): string | null {
  const keys = Object.keys(payload);

  if (keys.length === 0) {
    return "At least one field is required to update an expense";
  }

  if (
    payload.price !== undefined &&
    (Number.isNaN(Number(payload.price)) || Number(payload.price) < 0)
  ) {
    return "Price must be a non-negative number";
  }

  if (
    payload.incomingVat !== undefined &&
    (Number.isNaN(Number(payload.incomingVat)) ||
      Number(payload.incomingVat) < 0 ||
      Number(payload.incomingVat) > 100)
  ) {
    return "Incoming VAT must be a number between 0 and 100";
  }

  if (payload.expenseDate !== undefined && !isValidDate(payload.expenseDate)) {
    return "Expense date is invalid";
  }

  return null;
}

router.use(authenticateToken);

router.post(
  "/upload",
  upload.single("file"),
  (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded or invalid file type",
        error: "INVALID_FILE_UPLOAD",
      });
    }

    const filePath = `/uploads/${req.file.filename}`;
    res.status(200).json({
      success: true,
      data: { path: filePath },
    });
  },
);

router.post("/", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    const validationError = validateCreatePayload(
      req.body as Partial<CreateExpenseInput>,
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
        error: "INVALID_REQUEST_BODY",
      });
    }

    const payload: CreateExpenseInput = {
      productCategoryId: Number(req.body.productCategoryId),
      expenseName: String(req.body.expenseName).trim(),
      expenseNumber: String(req.body.expenseNumber).trim(),
      supplierName: String(req.body.supplierName).trim(),
      price: Number(req.body.price),
      incomingVat: Number(req.body.incomingVat),
      expenseDate: String(req.body.expenseDate),
      attachmentPath:
        req.body.attachmentPath === undefined ||
        req.body.attachmentPath === null
          ? null
          : String(req.body.attachmentPath).trim(),
    };

    const category = await findProductCategoryById(payload.productCategoryId);

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Invalid product category",
        error: "INVALID_PRODUCT_CATEGORY",
      });
    }

    const expense = await createExpense(userId, payload);

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      data: expense,
    });
  } catch (error) {
    console.error("❌ Create expense endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while creating the expense",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.get("/", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    const filters: ExpenseFilterInput = {};

    if (req.query.expenseName) {
      filters.expenseName = String(req.query.expenseName).trim();
    }

    if (req.query.expenseNumber) {
      filters.expenseNumber = String(req.query.expenseNumber).trim();
    }

    if (req.query.supplierName) {
      filters.supplierName = String(req.query.supplierName).trim();
    }

    if (req.query.fromDate) {
      filters.fromDate = String(req.query.fromDate);
    }

    if (req.query.toDate) {
      filters.toDate = String(req.query.toDate);
    }

    if (req.query.productCategoryId) {
      const productCategoryId = +req.query.productCategoryId;
      if (!Number.isNaN(productCategoryId) && productCategoryId > 0) {
        filters.productCategoryId = productCategoryId;
      }
    }

    const expenses = await getExpensesByUserId(userId, filters);

    return res.status(200).json({
      success: true,
      message: "Expenses fetched successfully",
      data: expenses,
    });
  } catch (error) {
    console.error("❌ Get expenses endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching expenses",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.get("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    const expenseId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    if (Number.isNaN(expenseId) || expenseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Expense ID must be a positive number",
        error: "INVALID_EXPENSE_ID",
      });
    }

    const expense = await getExpenseById(userId, expenseId);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
        error: "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense fetched successfully",
      data: expense,
    });
  } catch (error) {
    console.error("❌ Get expense endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching the expense",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.put("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    const expenseId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    if (Number.isNaN(expenseId) || expenseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Expense ID must be a positive number",
        error: "INVALID_EXPENSE_ID",
      });
    }

    const payload: UpdateExpenseInput = {
      ...(req.body.productCategoryId !== undefined && {
        productCategoryId: Number(req.body.productCategoryId),
      }),
      ...(req.body.expenseName !== undefined && {
        expenseName: String(req.body.expenseName).trim(),
      }),
      ...(req.body.expenseNumber !== undefined && {
        expenseNumber: String(req.body.expenseNumber).trim(),
      }),
      ...(req.body.supplierName !== undefined && {
        supplierName: String(req.body.supplierName).trim(),
      }),
      ...(req.body.price !== undefined && { price: Number(req.body.price) }),
      ...(req.body.incomingVat !== undefined && {
        incomingVat: Number(req.body.incomingVat),
      }),
      ...(req.body.expenseDate !== undefined && {
        expenseDate: String(req.body.expenseDate),
      }),
      ...(req.body.attachmentPath !== undefined && {
        attachmentPath:
          req.body.attachmentPath === null
            ? null
            : String(req.body.attachmentPath).trim(),
      }),
    };

    const validationError = validateUpdatePayload(payload);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
        error: "INVALID_REQUEST_BODY",
      });
    }

    if (payload.productCategoryId !== undefined) {
      const category = await findProductCategoryById(payload.productCategoryId);

      if (!category) {
        return res.status(400).json({
          success: false,
          message: "Invalid product category",
          error: "INVALID_PRODUCT_CATEGORY",
        });
      }
    }

    const updatedExpense = await updateExpense(userId, expenseId, payload);

    if (!updatedExpense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
        error: "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: updatedExpense,
    });
  } catch (error) {
    console.error("❌ Update expense endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while updating the expense",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    const expenseId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    if (Number.isNaN(expenseId) || expenseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Expense ID must be a positive number",
        error: "INVALID_EXPENSE_ID",
      });
    }

    const deleted = await deleteExpense(userId, expenseId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
        error: "EXPENSE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error("❌ Delete expense endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the expense",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

export default router;
