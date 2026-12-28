const Customer = require("./Customer");
const Invoice = require("./Invoice");
const InvoiceItem = require("./InvoiceItem");

console.log("Customer:", Customer.name);
console.log("Invoice:", Invoice.name);
console.log("InvoiceItem:", InvoiceItem.name);

Customer.hasMany(Invoice, { foreignKey: "customerId" });
Invoice.belongsTo(Customer, { foreignKey: "customerId" });

Invoice.hasMany(InvoiceItem, { foreignKey: "invoiceId" });
InvoiceItem.belongsTo(Invoice, { foreignKey: "invoiceId" });

module.exports = {
  Customer,
  Invoice,
  InvoiceItem,
};
