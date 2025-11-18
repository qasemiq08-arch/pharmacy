
const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');

// --- CONFIGURATION ---
const DB_PATH = path.join(__dirname, '..', 'database.sqlite');
const LOG_FILE = path.join(__dirname, 'inspect_log.txt');

// --- LOGGER ---
const logger = fs.createWriteStream(LOG_FILE, { flags: 'w' });
const log = (message) => {
    console.log(message);
    logger.write(`${new Date().toISOString()} - ${message}\n`);
};

// --- DATABASE SETUP ---
const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: DB_PATH,
    logging: false,
});

// --- MAIN FUNCTION ---
async function inspectDatabase() {
    log(`🚀 Starting database inspection...`);

    try {
        // 1. Connect to DB
        await sequelize.authenticate();
        log(`✅ Database connection OK`);

        // 2. Get all table names
        const tables = await sequelize.getQueryInterface().showAllTables();

        if (tables.length === 0) {
            log('⚠️ No tables found in the database.');
        } else {
            log(`
--- Tables in database ---`);
            tables.forEach(table => {
                log(`- ${table}`);
            });
            log(`------------------------`);
        }

    } catch (error) {
        log(`❌ ERROR: ${error.message}`);
        console.error(error);
    } finally {
        await sequelize.close();
        log(`
🔚 Inspection finished.`);
    }
}

inspectDatabase();
