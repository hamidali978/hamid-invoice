const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");
const { importInvoices } = require("../controllers/invoiceController");

router.post("/import", upload.single("file"), importInvoices);

module.exports = router;
