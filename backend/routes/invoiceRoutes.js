// const express = require("express");
// const router = express.Router();

// const upload = require("../middleware/uploadMiddleware");
// const { importInvoices } = require("../controllers/invoiceController");

// router.post("/import", upload.single("file"), importInvoices);

// module.exports = router;

const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");

const {
  importInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  getAllInvoices,
  getInvoiceById,
} = require("../controllers/invoiceController");

// Create invoice
router.post("/", createInvoice);

// Get all invoices
router.get("/", getAllInvoices);

// Bulk Excel / CSV import
router.post("/import", upload.single("file"), importInvoices);

// Get invoice by ID
router.get("/:id", getInvoiceById);

// Update invoice
router.put("/:id", updateInvoice);

// Delete invoice
router.delete("/:id", deleteInvoice);

module.exports = router;
