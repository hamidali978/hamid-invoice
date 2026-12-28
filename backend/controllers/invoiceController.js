const XLSX = require("xlsx");

const { Customer, Invoice, InvoiceItem } = require("../models");

const importInvoices = async (req, res) => {
  try {
    // 1. Check uploaded file
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload an Excel or CSV file",
      });
    }

    // 2. Read Excel / CSV file
    const workbook = XLSX.read(req.file.buffer);

    // 3. Get first worksheet
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    // 4. Convert worksheet into JSON
    const rows = XLSX.utils.sheet_to_json(sheet, {
      defval: "",
    });

    if (rows.length === 0) {
      return res.status(400).json({
        message: "The uploaded file is empty",
      });
    }

    const success = [];
    const failed = [];

    // 5. Process every invoice row
    for (const [index, row] of rows.entries()) {
      const transaction = await Invoice.sequelize.transaction();

      try {
        // Validate required fields
        const requiredFields = [
          "invoiceNumber",
          "customerId",
          "description",
          "quantity",
          "unitPrice",
        ];

        const missingFields = requiredFields.filter(
          (field) =>
            row[field] === "" ||
            row[field] === null ||
            row[field] === undefined,
        );

        if (missingFields.length > 0) {
          throw new Error(
            `Missing required fields: ${missingFields.join(", ")}`,
          );
        }

        // Validate numeric values
        const quantity = Number(row.quantity);
        const unitPrice = Number(row.unitPrice);
        const customerId = Number(row.customerId);

        if (!Number.isInteger(customerId) || customerId <= 0) {
          throw new Error("Invalid customer ID");
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
          throw new Error("Invalid quantity");
        }

        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          throw new Error("Invalid unit price");
        }

        // Check customer
        const customer = await Customer.findByPk(customerId, {
          transaction,
        });

        if (!customer) {
          throw new Error("Customer not found");
        }

        // Check duplicate invoice
        const existingInvoice = await Invoice.findOne({
          where: {
            invoiceNumber: String(row.invoiceNumber).trim(),
          },
          transaction,
        });

        if (existingInvoice) {
          throw new Error("Duplicate invoice number");
        }

        // Calculate invoice amount
        const subtotal = quantity * unitPrice;

        // Create invoice
        const invoice = await Invoice.create(
          {
            invoiceNumber: String(row.invoiceNumber).trim(),
            customerId,
            invoiceDate: row.invoiceDate || new Date(),
            subtotal,
            taxAmount: 0,
            totalAmount: subtotal,
          },
          { transaction },
        );

        // Create invoice item
        await InvoiceItem.create(
          {
            invoiceId: invoice.id,
            description: String(row.description).trim(),
            quantity,
            unitPrice,
            lineTotal: subtotal,
          },
          { transaction },
        );

        // Commit transaction
        await transaction.commit();

        success.push({
          row: index + 2,
          invoiceNumber: invoice.invoiceNumber,
          invoiceId: invoice.id,
        });
      } catch (error) {
        // Rollback invoice if item insertion fails
        await transaction.rollback();

        let errorMessage = error.message;

        // PostgreSQL duplicate constraint error
        if (error.original?.code === "23505") {
          errorMessage = "Duplicate invoice number";
        }

        failed.push({
          row: index + 2,
          invoiceNumber: row.invoiceNumber || null,
          error: errorMessage,
        });
      }
    }

    // 6. Return import report
    return res.status(200).json({
      message: "Invoice import completed",
      totalRows: rows.length,
      successCount: success.length,
      failedCount: failed.length,
      success,
      failed,
    });
  } catch (error) {
    console.error("Invoice import error:", error);

    return res.status(500).json({
      message: "Invoice import failed",
    });
  }
};

module.exports = {
  importInvoices,
};
