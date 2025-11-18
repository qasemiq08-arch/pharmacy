const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Order = require('./Order');
const User = require('./User');

const OrderStatusHistory = sequelize.define('OrderStatusHistory', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  previousStatus: {
    type: DataTypes.ENUM(
      'pending',
      'confirmed',
      'preparing',
      'ready_for_pickup',
      'shipped',
      'delivered',
      'cancelled',
      'refunded'
    ),
    allowNull: true,
  },
  newStatus: {
    type: DataTypes.ENUM(
      'pending',
      'confirmed',
      'preparing',
      'ready_for_pickup',
      'shipped',
      'delivered',
      'cancelled',
      'refunded'
    ),
    allowNull: false,
  },
  reason: {
    type: DataTypes.TEXT,
    allowNull: true, // دلیل تغییر وضعیت
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true, // یادداشت‌های داخلی
  },
}, {
  tableName: 'OrderStatusHistories',
  timestamps: true,
});

OrderStatusHistory.associate = (models) => {
  OrderStatusHistory.belongsTo(models.Order, { as: 'order', foreignKey: 'orderId' });
  OrderStatusHistory.belongsTo(models.User, { as: 'changedBy', foreignKey: 'changedById' });
};

module.exports = OrderStatusHistory;