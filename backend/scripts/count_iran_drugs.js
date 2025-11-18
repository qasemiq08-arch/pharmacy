const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../config/config.env'), override: true });

const { sequelize } = require('../config/db');
const IranDrug = require('../models/IranDrug');

async function main() {
  try {
    await sequelize.authenticate();
    const count = await IranDrug.count();
    console.log('IranDrug count:', count);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await sequelize.close();
  }
}

main();
