const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(process.env.PG_DATABASE, process.env.PG_USER, process.env.PG_PASSWORD, {
  host: process.env.PG_HOST,
  dialect: 'postgres',
});

let DB_READY = false;

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    DB_READY = true;
    console.log('PostgreSQL Connected...');
  } catch (error) {
    DB_READY = false;
    console.error('Unable to connect to the database:', error.message);
    console.warn('Continuing without DB connection for development purposes.');
  }
};

const isDbReady = () => DB_READY;

module.exports = { sequelize, connectDB, isDbReady };
