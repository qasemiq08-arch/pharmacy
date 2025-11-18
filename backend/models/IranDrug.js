const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const IranDrug = sequelize.define('IranDrug', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  genericCode: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  genericName: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  genericNameFa: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  brandName: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  brandNameFa: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  dosageForm: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  administrationRoute: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  supplier: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  timestamps: false
});

module.exports = IranDrug;
