const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const InvoiceItem = sequelize.define("InvoiceItem", {
  description: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  unitPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  lineTotal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
});

module.exports = InvoiceItem;
