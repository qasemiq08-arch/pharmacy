const { DataTypes, Sequelize } = require('sequelize');
const { sequelize } = require('../config/db');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  englishName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  brandName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  genericName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  genericCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  ircCode: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: true,
  },
  dosage: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  form: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  packaging: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  manufacturer: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  purchasePrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  sellingPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  lowStock: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
  },
  category: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // New fields for enhanced product management
  barcode: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  sku: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'discontinued'),
    defaultValue: 'active',
  },
  isFeatured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  tags: {
    type: DataTypes.JSONB,
    defaultValue: [],
  },
  supplier: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  darooyabId: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: true,
  },
  introduction: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  mechanism: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  pharmacokinetics: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
  indications: {
    type: DataTypes.JSONB, // Storing as JSONB for flexibility
    allowNull: true,
  },
  sideEffects: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  severeSideEffectWarning: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  drugInteractions: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  dosageForms: {
    type: DataTypes.JSONB, // Storing as JSONB for flexibility
    allowNull: true,
  },
  imageUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  refPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  isDrug: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  // فیلدهای جدید برای فروش آنلاین
  onlinePrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true, // قیمت ویژه آنلاین (اختیاری)
  },
  isAvailableOnline: {
    type: DataTypes.BOOLEAN,
    defaultValue: true, // آیا برای فروش آنلاین فعال است؟
  },
  requiresPrescription: {
    type: DataTypes.BOOLEAN,
    defaultValue: false, // آیا نیاز به نسخه پزشک دارد؟
  },
  maxOrderQuantity: {
    type: DataTypes.INTEGER,
    defaultValue: 10, // حداکثر تعداد مجاز در هر سفارش
  },
  reservedStock: {
    type: DataTypes.INTEGER,
    defaultValue: 0, // موجودی رزرو شده در سبدهای خرید
  },
  availableStock: {
    type: DataTypes.VIRTUAL,
    get() {
      return this.stock - this.reservedStock;
    }
  },
  weight: {
    type: DataTypes.DECIMAL(10, 3),
    allowNull: true, // وزن برای محاسبه هزینه ارسال (گرم)
  },
  dimensions: {
    type: DataTypes.JSONB, // ابعاد: {length, width, height} (سانتی‌متر)
    allowNull: true,
  },
  shippingClass: {
    type: DataTypes.ENUM('standard', 'fragile', 'temperature_sensitive', 'controlled'),
    defaultValue: 'standard', // کلاس ارسال
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    allowNull: false,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    allowNull: false,
  }
}, {
  tableName: 'Products',
  timestamps: false
});

// Associations
Product.associate = (models) => {
  // Many-to-many relationship with categories
  Product.belongsToMany(models.Category, { 
    through: 'ProductCategories',
    as: 'categories',
    foreignKey: 'productId',
    otherKey: 'categoryId'
  });
  
  // One-to-many relationship with attributes
  Product.hasMany(models.ProductAttribute, {
    as: 'attributes',
    foreignKey: 'productId'
  });
  
  // One-to-many relationship with images
  Product.hasMany(models.ProductImage, {
    as: 'images',
    foreignKey: 'productId'
  });
  
  // One-to-many relationship with inventory transactions
  Product.hasMany(models.InventoryTransaction, {
    as: 'inventoryTransactions',
    foreignKey: 'productId'
  });
};

module.exports = Product;
