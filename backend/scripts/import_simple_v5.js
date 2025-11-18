require('dotenv').config({ path: require('path').resolve(__dirname, '../config/config.env') });
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const IranDrug = require('../models/IranDrug');
const { sequelize } = require('../config/db');

const logStream = fs.createWriteStream(path.join(__dirname, 'import_log_v5.txt'), { flags: 'w' });
const log = (message) => {
  console.log(message);
  logStream.write(`${new Date().toISOString()} - ${message}\n`);
};

async function importSimpleDrugs() {
  log('🚀 Starting simple drug import process (row-by-row)...');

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

    let importedCount = 0;
    let errorCount = 0;

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      try {
        const drugData = {
          genericCode: row[0] ? row[0].toString().trim() : null,
          genericName: row[1] ? row[1].toString().trim() : '',
          brandName: row[2] ? row[2].toString().trim() : '',
          supplier: row[3] ? row[3].toString().trim() : ''
        };

        if (!drugData.genericName) continue;

        await IranDrug.create(drugData);
        importedCount++;

        if (importedCount % 1000 === 0) {
          log(`✅ Imported ${importedCount} drugs...`);
        }

      } catch (error) {
        errorCount++;
        if (errorCount < 10) { // Log first 10 errors
            log(`❌ Error on row ${i + 1}: ${error.message}`);
        }
      }
    }

    log('\n🎉 === IMPORT SUMMARY ===');
    log(`✅ Successfully imported: ${importedCount}`);
    log(`❌ Errors encountered: ${errorCount}`);

  } catch (error) {
    log(`❌ Fatal Error during import: ${error.stack}`);
  } finally {
    await sequelize.close();
    logStream.end();
  }
}

importSimpleDrugs();
