const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Order = require('./Order');

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  currency: {
    type: DataTypes.STRING(3),
    defaultValue: 'IRR', // ریال ایران
  },
  method: {
    type: DataTypes.ENUM('credit_card', 'debit_card', 'bank_transfer', 'digital_wallet', 'cash_on_delivery'),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'),
    defaultValue: 'pending',
  },
  gateway: {
    type: DataTypes.ENUM('zarinpal', 'payir', 'idpay', 'local'),
    allowNull: true,
  },
  transactionId: {
    type: DataTypes.STRING,
    allowNull: true, // شناسه تراکنش در درگاه پرداخت
  },
  referenceId: {
    type: DataTypes.STRING,
    allowNull: true, // شناسه مرجع برای پیگیری
  },
  trackingCode: {
    type: DataTypes.STRING,
    allowNull: true, // کد رهگیری پرداخت
  },
  errorMessage: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  paidAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  refundedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  refundAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  refundReason: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'Payments',
  timestamps: true,
});

Payment.associate = (models) => {
  Payment.belongsTo(models.Order, { as: 'order', foreignKey: 'orderId' });
};

module.exports = Payment;