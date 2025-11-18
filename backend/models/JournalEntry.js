const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const JournalEntry = sequelize.define('JournalEntry', {
  eventType: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  referenceType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  referenceId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  meta: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
});

module.exports = JournalEntry;