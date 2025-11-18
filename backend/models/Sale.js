const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Sale = sequelize.define('Sale', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  payments: {
    type: DataTypes.JSONB,
    allowNull: true, // { cash: 1, card: 2, credit: 3 }
  },
  insuranceProvider: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  insuranceShare: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  patientShare: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  prescriptionId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'Sales',
  timestamps: true, // createdAt and updatedAt
});

Sale.associate = (models) => {
  Sale.belongsTo(models.Customer, { as: 'customer', foreignKey: 'customerId' });
  Sale.belongsToMany(models.Product, { as: 'products', through: models.SaleItem, foreignKey: 'saleId', otherKey: 'productId' });
  Sale.hasMany(models.Transaction);
};

module.exports = Sale;
