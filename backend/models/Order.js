const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Customer = require('./Customer');
const ShoppingCart = require('./ShoppingCart');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  orderNumber: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM(
      'pending',           // در انتظار پردازش
      'confirmed',         // تأیید شده
      'preparing',         // در حال آماده‌سازی
      'ready_for_pickup',  // آماده تحویل
      'shipped',           // ارسال شده
      'delivered',         // تحویل داده شده
      'cancelled',         // لغو شده
      'refunded'           // بازگشت وجه
    ),
    defaultValue: 'pending',
  },
  type: {
    type: DataTypes.ENUM('online', 'in_store', 'phone'),
    defaultValue: 'online',
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  taxAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  shippingCost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  discountAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  paymentMethod: {
    type: DataTypes.ENUM('online', 'cash_on_delivery', 'card_on_delivery'),
    defaultValue: 'online',
  },
  paymentStatus: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
    defaultValue: 'pending',
  },
  prescriptionRequired: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  prescriptionVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  customerNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  estimatedDeliveryDate: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  deliveredAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'Orders',
  timestamps: true,
});

Order.associate = (models) => {
  Order.belongsTo(models.Customer, { as: 'customer', foreignKey: 'customerId' });
  Order.belongsTo(models.ShoppingCart, { as: 'cart', foreignKey: 'cartId' });
  Order.hasMany(models.OrderItem, { as: 'items', foreignKey: 'orderId' });
  Order.hasMany(models.Payment, { as: 'payments', foreignKey: 'orderId' });
  Order.hasOne(models.Shipping, { as: 'shipping', foreignKey: 'orderId' });
  Order.hasMany(models.OrderStatusHistory, { as: 'statusHistory', foreignKey: 'orderId' });
};

// ایجاد شماره سفارش قبل از ذخیره
Order.beforeCreate(async (order) => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  order.orderNumber = `RX${timestamp}${random}`;
});

module.exports = Order;