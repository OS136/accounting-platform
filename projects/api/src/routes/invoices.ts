import express from "express";
import {
  authenticateToken,
  type AuthenticatedRequest,
} from "../middleware/auth";
import {
  createInvoice,
  deleteInvoice,
  findProductCategoryById,
  getInvoiceById,
  getInvoicesByUserId,
  getProductCategories,
  updateInvoice,
  type CreateInvoiceInput,
  type UpdateInvoiceInput,
  type InvoiceFilterInput,
} from "../services/invoiceService";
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
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

function validateCreatePayload(
  payload: Partial<CreateInvoiceInput>,
): string | null {
  const requiredFields: Array<keyof CreateInvoiceInput> = [
    "productCategoryId",
    "invoiceName",
    "invoiceNumber",
    "price",
    "clientName",
    "clientEmail",
    "clientPhone",
    "orgNumber",
    "outgoingVat",
    "createdDate",
    "endingDate",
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

  if (!isValidEmail(String(payload.clientEmail))) {
    return "Please provide a valid client email address";
  }

  const price = Number(payload.price);
  if (Number.isNaN(price) || price < 0) {
    return "Price must be a non-negative number";
  }

  const outgoingVat = Number(payload.outgoingVat);
  if (Number.isNaN(outgoingVat) || outgoingVat < 0 || outgoingVat > 100) {
    return "Outgoing VAT must be a number between 0 and 100";
  }

  if (!isValidDate(String(payload.createdDate))) {
    return "Invoice created date is invalid";
  }

  if (!isValidDate(String(payload.endingDate))) {
    return "Invoice ending date is invalid";
  }

  return null;
}

function validateUpdatePayload(payload: UpdateInvoiceInput): string | null {
  const keys = Object.keys(payload);

  if (keys.length === 0) {
    return "At least one field is required to update an invoice";
  }

  if (payload.clientEmail !== undefined && !isValidEmail(payload.clientEmail)) {
    return "Please provide a valid client email address";
  }

  if (
    payload.price !== undefined &&
    (Number.isNaN(Number(payload.price)) || Number(payload.price) < 0)
  ) {
    return "Price must be a non-negative number";
  }

  if (
    payload.outgoingVat !== undefined &&
    (Number.isNaN(Number(payload.outgoingVat)) ||
      Number(payload.outgoingVat) < 0 ||
      Number(payload.outgoingVat) > 100)
  ) {
    return "Outgoing VAT must be a number between 0 and 100";
  }

  if (payload.createdDate !== undefined && !isValidDate(payload.createdDate)) {
    return "Invoice created date is invalid";
  }

  if (payload.endingDate !== undefined && !isValidDate(payload.endingDate)) {
    return "Invoice ending date is invalid";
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

router.get("/categories", async (_req, res) => {
  try {
    const categories = await getProductCategories();

    res.status(200).json({
      success: true,
      message: "Product categories fetched successfully",
      data: categories,
    });
  } catch (error) {
    console.error("❌ Get categories endpoint error:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while fetching product categories",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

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
      req.body as Partial<CreateInvoiceInput>,
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
        error: "INVALID_REQUEST_BODY",
      });
    }

    const payload: CreateInvoiceInput = {
      productCategoryId: Number(req.body.productCategoryId),
      invoiceName: String(req.body.invoiceName).trim(),
      invoiceNumber: String(req.body.invoiceNumber).trim(),
      price: Number(req.body.price),
      clientName: String(req.body.clientName).trim(),
      clientEmail: String(req.body.clientEmail).trim(),
      clientPhone: String(req.body.clientPhone).trim(),
      orgNumber: String(req.body.orgNumber).trim(),
      outgoingVat: Number(req.body.outgoingVat),
      createdDate: String(req.body.createdDate),
      endingDate: String(req.body.endingDate),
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

    const invoice = await createInvoice(userId, payload);

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      data: invoice,
    });
  } catch (error) {
    console.error("❌ Create invoice endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while creating the invoice",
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

    const filters: InvoiceFilterInput = {};

    if (req.query.invoiceName) {
      filters.invoiceName = String(req.query.invoiceName).trim();
    }
    if (req.query.invoiceNumber) {
      filters.invoiceNumber = String(req.query.invoiceNumber).trim();
    }

    if (req.query.fromDate) {
      filters.fromDate = String(req.query.fromDate);
    }

    if (req.query.toDate) {
      filters.toDate = String(req.query.toDate);
    }

    if (req.query.clientName) {
      filters.clientName = String(req.query.clientName).trim();
    }

    if (req.query.productCategoryId) {
      const productCategoryId = +req.query.productCategoryId;
      if (!Number.isNaN(productCategoryId) && productCategoryId > 0) {
        filters.productCategoryId = productCategoryId;
      }
    }

    const invoices = await getInvoicesByUserId(userId, filters);

    return res.status(200).json({
      success: true,
      message: "Invoices fetched successfully",
      data: invoices,
    });
  } catch (error) {
    console.error("❌ Get invoices endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching invoices",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.get("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    const invoiceId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    if (Number.isNaN(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invoice ID must be a positive number",
        error: "INVALID_INVOICE_ID",
      });
    }

    const invoice = await getInvoiceById(userId, invoiceId);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
        error: "INVOICE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Invoice fetched successfully",
      data: invoice,
    });
  } catch (error) {
    console.error("❌ Get invoice endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching the invoice",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.put("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    const invoiceId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    if (Number.isNaN(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invoice ID must be a positive number",
        error: "INVALID_INVOICE_ID",
      });
    }

    const payload: UpdateInvoiceInput = {
      ...(req.body.productCategoryId !== undefined && {
        productCategoryId: Number(req.body.productCategoryId),
      }),
      ...(req.body.invoiceNumber !== undefined && {
        invoiceNumber: String(req.body.invoiceNumber).trim(),
      }),
      ...(req.body.price !== undefined && { price: Number(req.body.price) }),
      ...(req.body.clientName !== undefined && {
        clientName: String(req.body.clientName).trim(),
      }),
      ...(req.body.clientEmail !== undefined && {
        clientEmail: String(req.body.clientEmail).trim(),
      }),
      ...(req.body.clientPhone !== undefined && {
        clientPhone: String(req.body.clientPhone).trim(),
      }),
      ...(req.body.orgNumber !== undefined && {
        orgNumber: String(req.body.orgNumber).trim(),
      }),
      ...(req.body.outgoingVat !== undefined && {
        outgoingVat: Number(req.body.outgoingVat),
      }),
      ...(req.body.createdDate !== undefined && {
        createdDate: String(req.body.createdDate),
      }),
      ...(req.body.endingDate !== undefined && {
        endingDate: String(req.body.endingDate),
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

    const updatedInvoice = await updateInvoice(userId, invoiceId, payload);

    if (!updatedInvoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
        error: "INVOICE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Invoice updated successfully",
      data: updatedInvoice,
    });
  } catch (error) {
    console.error("❌ Update invoice endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while updating the invoice",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user?.userId;
    const invoiceId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context is missing from authentication token",
        error: "MISSING_USER_CONTEXT",
      });
    }

    if (Number.isNaN(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invoice ID must be a positive number",
        error: "INVALID_INVOICE_ID",
      });
    }

    const deleted = await deleteInvoice(userId, invoiceId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
        error: "INVOICE_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Invoice deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error("❌ Delete invoice endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the invoice",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
});

export default router;
