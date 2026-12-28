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

// CREATE INVOICE WITH ITEMS
const createInvoice = async (req, res) => {
  const transaction = await Invoice.sequelize.transaction();

  try {
    const {
      invoiceNumber,
      customerId,
      invoiceDate,
      taxAmount = 0,
      items,
    } = req.body;

    if (
      !invoiceNumber ||
      !customerId ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      await transaction.rollback();

      return res.status(400).json({
        message: "Invoice number, customer ID and items are required",
      });
    }

    const customer = await Customer.findByPk(customerId, {
      transaction,
    });

    if (!customer) {
      await transaction.rollback();

      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const existingInvoice = await Invoice.findOne({
      where: { invoiceNumber },
      transaction,
    });

    if (existingInvoice) {
      await transaction.rollback();

      return res.status(409).json({
        message: "Duplicate invoice number",
      });
    }

    let subtotal = 0;

    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !item.description?.trim() ||
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        throw new Error("Invalid invoice item details");
      }

      subtotal += quantity * unitPrice;
    }

    const tax = Number(taxAmount);

    if (!Number.isFinite(tax) || tax < 0) {
      throw new Error("Invalid tax amount");
    }

    const invoice = await Invoice.create(
      {
        invoiceNumber: invoiceNumber.trim(),
        customerId,
        invoiceDate: invoiceDate || new Date(),
        subtotal,
        taxAmount: tax,
        totalAmount: subtotal + tax,
      },
      { transaction },
    );

    const invoiceItems = items.map((item) => ({
      invoiceId: invoice.id,
      description: item.description.trim(),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      lineTotal: Number(item.quantity) * Number(item.unitPrice),
    }));

    await InvoiceItem.bulkCreate(invoiceItems, {
      transaction,
    });

    await transaction.commit();

    const createdInvoice = await Invoice.findByPk(invoice.id, {
      include: [Customer, InvoiceItem],
    });

    return res.status(201).json({
      message: "Invoice created successfully",
      invoice: createdInvoice,
    });
  } catch (error) {
    await transaction.rollback();

    if (error.original?.code === "23505") {
      return res.status(409).json({
        message: "Duplicate invoice number",
      });
    }

    console.error("Create invoice error:", error);

    return res.status(400).json({
      message: error.message || "Failed to create invoice",
    });
  }
};
const getAllInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.findAll({
      include: [
        {
          model: Customer,
        },
        {
          model: InvoiceItem,
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      count: invoices.length,
      invoices,
    });
  } catch (error) {
    console.error("Get all invoices error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch invoices",
    });
  }
};

const getInvoiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID",
      });
    }

    const invoice = await Invoice.findByPk(id, {
      include: [
        {
          model: Customer,
        },
        {
          model: InvoiceItem,
        },
      ],
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    return res.status(200).json({
      success: true,
      invoice,
    });
  } catch (error) {
    console.error("Get invoice by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch invoice",
    });
  }
};

// UPDATE INVOICE AND ITS ITEMS
const updateInvoice = async (req, res) => {
  const transaction = await Invoice.sequelize.transaction();

  try {
    const { id } = req.params;
    const { customerId, invoiceDate, taxAmount, items } = req.body;

    const invoice = await Invoice.findByPk(id, {
      transaction,
    });

    if (!invoice) {
      await transaction.rollback();

      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    if (customerId !== undefined) {
      const customer = await Customer.findByPk(customerId, {
        transaction,
      });

      if (!customer) {
        throw new Error("Customer not found");
      }

      invoice.customerId = customerId;
    }

    if (invoiceDate !== undefined) {
      invoice.invoiceDate = invoiceDate;
    }

    if (items !== undefined) {
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error("At least one invoice item is required");
      }

      let subtotal = 0;

      for (const item of items) {
        const quantity = Number(item.quantity);
        const unitPrice = Number(item.unitPrice);

        if (
          !item.description?.trim() ||
          !Number.isInteger(quantity) ||
          quantity <= 0 ||
          !Number.isFinite(unitPrice) ||
          unitPrice < 0
        ) {
          throw new Error("Invalid invoice item details");
        }

        subtotal += quantity * unitPrice;
      }

      invoice.subtotal = subtotal;

      await InvoiceItem.destroy({
        where: { invoiceId: id },
        transaction,
      });

      await InvoiceItem.bulkCreate(
        items.map((item) => ({
          invoiceId: id,
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          lineTotal: Number(item.quantity) * Number(item.unitPrice),
        })),
        { transaction },
      );
    }

    if (taxAmount !== undefined) {
      const tax = Number(taxAmount);

      if (!Number.isFinite(tax) || tax < 0) {
        throw new Error("Invalid tax amount");
      }

      invoice.taxAmount = tax;
    }

    invoice.totalAmount = Number(invoice.subtotal) + Number(invoice.taxAmount);

    await invoice.save({ transaction });

    await transaction.commit();

    const updatedInvoice = await Invoice.findByPk(id, {
      include: [Customer, InvoiceItem],
    });

    return res.status(200).json({
      message: "Invoice updated successfully",
      invoice: updatedInvoice,
    });
  } catch (error) {
    await transaction.rollback();

    console.error("Update invoice error:", error);

    return res.status(400).json({
      message: error.message || "Failed to update invoice",
    });
  }
};

// DELETE INVOICE AND ITS ITEMS
const deleteInvoice = async (req, res) => {
  const transaction = await Invoice.sequelize.transaction();

  try {
    const { id } = req.params;

    const invoice = await Invoice.findByPk(id, {
      transaction,
    });

    if (!invoice) {
      await transaction.rollback();

      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    await InvoiceItem.destroy({
      where: { invoiceId: id },
      transaction,
    });

    await invoice.destroy({ transaction });

    await transaction.commit();

    return res.status(200).json({
      message: "Invoice and its items deleted successfully",
    });
  } catch (error) {
    await transaction.rollback();

    console.error("Delete invoice error:", error);

    return res.status(500).json({
      message: "Failed to delete invoice",
    });
  }
};
module.exports = {
  importInvoices,
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
};
