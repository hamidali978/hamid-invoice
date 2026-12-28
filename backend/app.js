const express = require("express");
const cors = require("cors");
const invoiceRoutes = require("./routes/invoiceRoutes");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/invoices", invoiceRoutes);
app.get("/", (req, res) => {
  res.json({
    message: "Invoice API is running",
  });
});

module.exports = app;
