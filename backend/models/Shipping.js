const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Order = require('./Order');

const Shipping = sequelize.define('Shipping', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  method: {
    type: DataTypes.ENUM('pickup', 'local_delivery', 'express_delivery', 'postal'),
    defaultValue: 'local_delivery',
  },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'shipped', 'in_transit', 'delivered', 'failed'),
    defaultValue: 'pending',
  },
  recipientName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  recipientPhone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  postalCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  province: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  trackingNumber: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  carrier: {
    type: DataTypes.STRING,
    allowNull: true, // نام شرکت حمل و نقل
  },
  estimatedDelivery: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  shippedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  deliveredAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  deliveryInstructions: {
    type: DataTypes.TEXT,
    allowNull: true, // دستورالعمل‌های تحویل
  },
  cost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
}, {
  tableName: 'Shippings',
  timestamps: true,
});

Shipping.associate = (models) => {
  Shipping.belongsTo(models.Order, { as: 'order', foreignKey: 'orderId' });
};

module.exports = Shipping;