require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const IranDrug = require('../models/IranDrug');
const { sequelize } = require('../config/db');

const logStream = fs.createWriteStream(path.join(__dirname, 'import_log_v4.txt'), { flags: 'w' });
const log = (message) => {
  console.log(message);
  logStream.write(`${new Date().toISOString()} - ${message}\n`);
};

async function importSimpleDrugs() {
  log('🚀 Starting simple drug import process...');

  try {
    await sequelize.authenticate();
    log('✅ Database connected successfully.');

    await IranDrug.sync({ force: true });
    log('✅ IranDrug table created successfully.');

    log('📖 Reading Excel file...');
    const workbook = xlsx.readFile(path.join(__dirname, 'Iran_pharma.xlsx'));
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

    log(`📊 Found ${data.length - 1} drug entries in Excel file`);

    const drugsToInsert = data.slice(1).map(row => ({
      genericCode: row[0] ? row[0].toString().trim() : null,
      genericName: row[1] ? row[1].toString().trim() : '',
      brandName: row[2] ? row[2].toString().trim() : '',
      supplier: row[3] ? row[3].toString().trim() : ''
    }));

    await IranDrug.bulkCreate(drugsToInsert);
    log(`✅ Successfully imported ${drugsToInsert.length} drugs.`);

  } catch (error) {
    log(`❌ Error during import: ${error.stack}`);
  } finally {
    await sequelize.close();
    logStream.end();
  }
}

importSimpleDrugs();
