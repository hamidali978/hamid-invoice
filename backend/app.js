const express = require("express");
const cors = require("cors");
const invoiceRoutes = require("./routes/invoiceRoutes");
const customerRoutes = require("./routes/customerRoutes");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/invoices", invoiceRoutes);
app.use("/api/customers", customerRoutes);
app.get("/", (req, res) => {
  res.json({
    message: "Invoice API is running",
  });
});

module.exports = app;
