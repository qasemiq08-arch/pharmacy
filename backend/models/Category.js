const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Category = sequelize.define('Category', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  nameFa: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  parentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'Categories',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  level: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  path: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  icon: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  imageUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  metaTitle: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  metaDescription: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  slug: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
}, {
  tableName: 'Categories',
  timestamps: true,
  indexes: [
    {
      fields: ['parentId'],
    },
    {
      fields: ['slug'],
    },
    {
      fields: ['path'],
    },
  ],
});

// Associations
Category.associate = (models) => {
  Category.belongsTo(Category, { 
    as: 'parent', 
    foreignKey: 'parentId',
    constraints: false
  });
  
  Category.hasMany(Category, { 
    as: 'children', 
    foreignKey: 'parentId',
    constraints: false
  });
  
  Category.belongsToMany(models.Product, { 
    through: 'ProductCategories',
    as: 'products',
    foreignKey: 'categoryId',
    otherKey: 'productId'
  });
};

module.exports = Category;