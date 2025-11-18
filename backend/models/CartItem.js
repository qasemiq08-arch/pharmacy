const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const ShoppingCart = require('./ShoppingCart');
const Product = require('./Product');

const CartItem = sequelize.define('CartItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  totalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'CartItems',
  timestamps: true,
});

// Associations
CartItem.belongsTo(ShoppingCart, { as: 'cart', foreignKey: 'cartId' });
ShoppingCart.hasMany(CartItem, { as: 'items', foreignKey: 'cartId' });

CartItem.belongsTo(Product, { as: 'product', foreignKey: 'productId' });
Product.hasMany(CartItem, { as: 'cartItems', foreignKey: 'productId' });

module.exports = CartItem;
