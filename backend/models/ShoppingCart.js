const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Customer = require('./Customer');

// مدل ساده سبد خرید برای رفع خطاهای وابستگی
const ShoppingCart = sequelize.define('ShoppingCart', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'checked_out', 'abandoned'),
    defaultValue: 'active',
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'ShoppingCarts',
  timestamps: true,
});

// ارتباط با مشتری (طرف مقابل در Customer تعریف شده است)
ShoppingCart.belongsTo(Customer, { as: 'customer', foreignKey: 'customerId' });

module.exports = ShoppingCart;
