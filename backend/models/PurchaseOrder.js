const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Product = require('./Product');
const User = require('./User');

const PurchaseOrder = sequelize.define('PurchaseOrder', {
  supplier: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('draft', 'ordered', 'confirmed', 'shipped', 'partially_received', 'received', 'canceled'),
    defaultValue: 'ordered',
  },
  notes: {
    type: DataTypes.TEXT,
  },
  totalCost: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  receivedAt: {
    type: DataTypes.DATE,
  },
});

const PurchaseOrderItem = sequelize.define('PurchaseOrderItem', {
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
    },
  },
  unitPrice: {
    type: DataTypes.FLOAT,
  },
  receivedQuantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
    },
  },
});

const PurchaseOrderStatusHistory = sequelize.define('PurchaseOrderStatusHistory', {
  status: {
    type: DataTypes.ENUM('draft', 'ordered', 'confirmed', 'shipped', 'partially_received', 'received', 'canceled'),
  },
});

PurchaseOrder.hasMany(PurchaseOrderItem);
PurchaseOrderItem.belongsTo(PurchaseOrder);
PurchaseOrderItem.belongsTo(Product);
Product.hasMany(PurchaseOrderItem);

PurchaseOrder.hasMany(PurchaseOrderStatusHistory);
PurchaseOrderStatusHistory.belongsTo(PurchaseOrder);
PurchaseOrderStatusHistory.belongsTo(User, { as: 'changedBy' });

PurchaseOrder.belongsTo(User, { as: 'createdBy' });
PurchaseOrder.belongsTo(User, { as: 'receivedBy' });

module.exports = { PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatusHistory };
