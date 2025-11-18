const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Product = require('./Product');
const Sale = require('./Sale');
const Customer = require('./Customer');

const Return = sequelize.define('Return', {
  totalRefund: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  notes: {
    type: DataTypes.TEXT,
  },
});

const ReturnItem = sequelize.define('ReturnItem', {
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
    },
  },
  unitPrice: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  reason: {
    type: DataTypes.ENUM('damaged', 'wrong_item', 'unwanted', 'expired', 'other'),
    allowNull: false,
  },
});

Return.belongsToMany(Product, { through: ReturnItem });
Product.belongsToMany(Return, { through: ReturnItem });

Return.belongsTo(Sale);
Sale.hasMany(Return);

Return.belongsTo(Customer);
Customer.hasMany(Return);

module.exports = { Return, ReturnItem };
