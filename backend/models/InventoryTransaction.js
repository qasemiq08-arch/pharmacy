const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Product = require('./Product');
const Sale = require('./Sale');
const { Return } = require('./Return');
const User = require('./User');
const ShoppingCart = require('./ShoppingCart');
const Order = require('./Order');

const InventoryTransaction = sequelize.define('InventoryTransaction', {
  type: {
    type: DataTypes.ENUM('in', 'out', 'adjust', 'sale', 'return', 'reserve', 'release'),
    allowNull: false,
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
    },
  },
  oldStock: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  newStock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0,
    },
  },
  reason: {
    type: DataTypes.STRING,
  },
  // فیلدهای جدید برای رزرو و سفارشات آنلاین
  refCartId: {
    type: DataTypes.INTEGER,
    allowNull: true, // مرجع سبد خرید برای رزرو
  },
  refOrderId: {
    type: DataTypes.INTEGER,
    allowNull: true, // مرجع سفارش
  },
  expiryDate: {
    type: DataTypes.DATE,
    allowNull: true, // تاریخ انقضا برای این تراکنش خاص
  },
  batchNumber: {
    type: DataTypes.STRING,
    allowNull: true, // شماره بچ
  },
});

InventoryTransaction.belongsTo(Product);
Product.hasMany(InventoryTransaction);

InventoryTransaction.belongsTo(Sale);
Sale.hasMany(InventoryTransaction);

InventoryTransaction.belongsTo(Return);
Return.hasMany(InventoryTransaction);

InventoryTransaction.belongsTo(ShoppingCart, { as: 'refCart', foreignKey: 'refCartId' });
ShoppingCart.hasMany(InventoryTransaction, { as: 'inventoryTransactions', foreignKey: 'refCartId' });

InventoryTransaction.belongsTo(Order, { as: 'refOrder', foreignKey: 'refOrderId' });
Order.hasMany(InventoryTransaction, { as: 'inventoryTransactions', foreignKey: 'refOrderId' });

InventoryTransaction.belongsTo(User, { as: 'performedBy' });
User.hasMany(InventoryTransaction, { foreignKey: 'performedById' });

module.exports = InventoryTransaction;
