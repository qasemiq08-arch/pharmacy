const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Order = require('./Order');
const Product = require('./Product');

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
    },
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  totalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  discountAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  prescriptionRequired: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  prescriptionImage: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  prescriptionVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  batchNumber: {
    type: DataTypes.STRING,
    allowNull: true, // شماره بچ برای داروها
  },
  expiryDate: {
    type: DataTypes.DATE,
    allowNull: true, // تاریخ انقضا
  },
}, {
  tableName: 'OrderItems',
  timestamps: true,
});

OrderItem.associate = (models) => {
  OrderItem.belongsTo(models.Order, { as: 'order', foreignKey: 'orderId' });
  OrderItem.belongsTo(models.Product, { as: 'product', foreignKey: 'productId' });
};

module.exports = OrderItem;