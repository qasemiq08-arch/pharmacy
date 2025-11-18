const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Transaction = sequelize.define('Transaction', {
  type: {
    type: DataTypes.ENUM('sale', 'purchase', 'expense'),
    allowNull: false,
  },
  amount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  description: {
    type: DataTypes.STRING,
  },
});

Transaction.associate = (models) => {
  Transaction.belongsTo(models.Sale);
};

module.exports = Transaction;
