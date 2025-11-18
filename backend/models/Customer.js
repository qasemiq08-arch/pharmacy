const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Customer = sequelize.define('Customer', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING,
    validate: {
      isEmail: true,
    },
  },
  // اطلاعات اضافی برای فروش آنلاین
  nationalId: {
    type: DataTypes.STRING,
    allowNull: true, // کد ملی
  },
  birthDate: {
    type: DataTypes.DATE,
    allowNull: true, // تاریخ تولد
  },
  gender: {
    type: DataTypes.ENUM('male', 'female'),
    allowNull: true,
  },
  // اطلاعات آدرس پیش‌فرض
  defaultAddress: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  city: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  province: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  postalCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // اطلاعات پزشکی
  allergies: {
    type: DataTypes.TEXT, // تغییر از STRING به TEXT
  },
  medicalConditions: {
    type: DataTypes.TEXT, // بیماری‌های زمینه‌ای
  },
  currentMedications: {
    type: DataTypes.TEXT, // داروهای مصرفی فعلی
  },
  emergencyContact: {
    type: DataTypes.JSONB, // {name, phone, relationship}
    allowNull: true,
  },
  // اطلاعات حساب کاربری
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  verificationCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  verificationExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
  },
}, {
  tableName: 'Customers',
  timestamps: true,
});

Customer.associate = (models) => {
  Customer.hasMany(models.ShoppingCart, { as: 'shoppingCarts', foreignKey: 'customerId' });
  Customer.hasMany(models.Order, { as: 'orders', foreignKey: 'customerId' });
};

module.exports = Customer;
