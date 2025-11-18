const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const connectDB = require('./config/db');



const app = express();

// Security headers
app.use(helmet());
// Body parser
app.use(express.json());

// Enable CORS with env origin and credentials
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({ origin: allowedOrigin, credentials: true }));
// Basic rate limiting for public endpoints
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 });
app.use(limiter);

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

const swaggerUi = require('swagger-ui-express');
const swaggerDocs = require('./config/swagger');

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Mount routers
const auth = require('./routes/auth');
app.use('/api/v1/auth', auth);
app.use('/api/v1/products', require('./routes/products'));
app.use('/api/v1/sales', require('./routes/sales'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/customers', require('./routes/customers'));
app.use('/api/v1/returns', require('./routes/returns'));
app.use('/api/v1/inventory-transactions', require('./routes/inventory-transactions'));
app.use('/api/v1/dashboard', require('./routes/dashboard'));
app.use('/api/v1/purchase-orders', require('./routes/purchase-orders'));
// IranDrugs table (imported from Excel) viewing API
app.use('/api/v1/iran-drugs', require('./routes/iran-drugs'));

// مسیرهای جدید برای داروخانه آنلاین
app.use('/api/v1/shopping-cart', require('./routes/shopping-cart'));
app.use('/api/v1/orders', require('./routes/orders'));
app.use('/api/v1/payments', require('./routes/payments'));

// مسیرهای همگام‌سازی موجودی انبار
app.use('/api/v1/inventory-sync', require('./routes/inventorySync'));

// دسته‌بندی‌ها
app.use('/api/v1/categories', require('./routes/categories'));

const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;
