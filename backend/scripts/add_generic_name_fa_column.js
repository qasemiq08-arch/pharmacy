require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const fs = require('fs');
const path = require('path');
const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');

const logPath = path.join(__dirname, 'add_column_log.txt');
const logStream = fs.createWriteStream(logPath, { flags: 'w' });
const log = (msg) => {
  console.log(msg);
  logStream.write(`${new Date().toISOString()} - ${msg}\n`);
};

async function run() {
  const qi = sequelize.getQueryInterface();
  const tableName = 'IranDrugs'; // Sequelize pluralizes model name by default

  try {
    log('🚀 Starting add-column migration for IranDrugs.genericNameFa ...');
    await sequelize.authenticate();
    log('✅ Database connection OK');

    const desc = await qi.describeTable(tableName);
    const hasColumn = !!desc['genericNameFa'];
    log(`ℹ️ Current columns: ${Object.keys(desc).join(', ')}`);

    if (hasColumn) {
      log('✅ Column genericNameFa already exists. No action needed.');
    } else {
      log('📦 Adding column genericNameFa (TEXT, nullable) ...');
      await qi.addColumn(tableName, 'genericNameFa', {
        type: DataTypes.TEXT,
        allowNull: true,
      });
      log('✅ Column genericNameFa added successfully.');
    }

    const finalDesc = await qi.describeTable(tableName);
    log(`🔎 Columns after migration: ${Object.keys(finalDesc).join(', ')}`);
    
  } catch (err) {
    log(`❌ Migration error: ${err.stack || err.message}`);
  } finally {
    await sequelize.close();
    log('🔚 Migration finished.');
    logStream.end();
  }
}

run();

