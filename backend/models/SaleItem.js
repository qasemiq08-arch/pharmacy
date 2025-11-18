const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const SaleItem = sequelize.define('SaleItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
}, {
  tableName: 'SaleItems',
  timestamps: false,
});

module.exports = SaleItem;
