const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ProductAttribute = sequelize.define('ProductAttribute', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  nameFa: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  value: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  valueType: {
    type: DataTypes.ENUM('string', 'number', 'boolean', 'date', 'json'),
    defaultValue: 'string',
  },
  unit: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  isFilterable: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isRequired: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'ProductAttributes',
  timestamps: true,
  indexes: [
    {
      fields: ['productId'],
    },
    {
      fields: ['name'],
    },
  ],
});

// Associations
ProductAttribute.associate = (models) => {
  ProductAttribute.belongsTo(models.Product, { 
    foreignKey: 'productId',
    as: 'product'
  });
};

module.exports = ProductAttribute;