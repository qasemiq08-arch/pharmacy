const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ProductImage = sequelize.define('ProductImage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  url: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  alt: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  caption: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  isPrimary: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  fileSize: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  mimeType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  dimensions: {
    type: DataTypes.JSON,
    allowNull: true,
  },
}, {
  tableName: 'ProductImages',
  timestamps: true,
  indexes: [
    {
      fields: ['productId'],
    },
    {
      fields: ['isPrimary'],
    },
    {
      fields: ['sortOrder'],
    },
  ],
});

// Associations
ProductImage.associate = (models) => {
  ProductImage.belongsTo(models.Product, { 
    foreignKey: 'productId',
    as: 'product'
  });
};

module.exports = ProductImage;