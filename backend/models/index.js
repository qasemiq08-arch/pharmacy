const { sequelize } = require('../config/db');
const Customer = require('./Customer');
const InventoryTransaction = require('./InventoryTransaction');
const Product = require('./Product');
const PurchaseOrder = require('./PurchaseOrder');
const Return = require('./Return');
const Sale = require('./Sale');
const SaleItem = require('./SaleItem');
const Transaction = require('./Transaction');
const User = require('./User');
const ShoppingCart = require('./ShoppingCart');
const CartItem = require('./CartItem');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const Payment = require('./Payment');
const Shipping = require('./Shipping');
const OrderStatusHistory = require('./OrderStatusHistory');
const IranDrug = require('./IranDrug');
const Category = require('./Category');
const ProductAttribute = require('./ProductAttribute');
const ProductImage = require('./ProductImage');
const JournalEntry = require('./JournalEntry');

const db = {
  sequelize,
  Customer,
  InventoryTransaction,
  Product,
  PurchaseOrder,
  Return,
  Sale,
  SaleItem,
  Transaction,
  User,
  ShoppingCart,
  CartItem,
  Order,
  OrderItem,
  Payment,
  Shipping,
  OrderStatusHistory,
  IranDrug,
  Category,
  ProductAttribute,
  ProductImage,
  JournalEntry,
};

// Associations
Object.values(db).forEach((model) => {
  if (model.associate) {
    model.associate(db);
  }
});

module.exports = db;
