const dotenv = require('dotenv');
dotenv.config({ path: './config/config.env', override: true });
process.env.DB_DRIVER = process.env.DB_DRIVER || 'postgres';

const app = require('./app');
const { connectDB, sequelize } = require('./config/db');
const { umzug } = require('./config/migrations');

// Connect to database
connectDB();

umzug.up()
  .then(() => {
    console.log('Migrations executed successfully');
    if (process.env.NODE_ENV !== 'production') {
      sequelize.sync()
        .then(() => console.log('Database synchronized'))
        .catch((err) => console.warn('Database sync skipped due to connection error:', err?.message));
    }
  })
  .catch((err) => {
    console.warn('Migrations failed:', err?.message);
  });

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(
    `Server running in ${process.env.NODE_ENV} mode on port ${PORT}`
  );
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
