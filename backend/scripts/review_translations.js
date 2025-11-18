
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const fs = require('fs');

// --- CONFIGURATION ---
const DB_PATH = path.join(__dirname, '..', 'database.sqlite');
const LOG_FILE = path.join(__dirname, 'review_log.txt');
const SAMPLE_SIZE = 20;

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

const IranDrug = sequelize.define('IranDrug', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    genericCode: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    genericName: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    brandName: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    supplier: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    genericNameFa: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'IranDrugs',
    timestamps: false
});

// --- MAIN FUNCTION ---
async function reviewTranslations() {
    log(`🚀 Starting translation review...`);

    try {
        // 1. Connect to DB
        await sequelize.authenticate();
        log(`✅ Database connection OK`);

        // 2. Fetch random samples
        const drugs = await IranDrug.findAll({
            order: sequelize.random(),
            limit: SAMPLE_SIZE
        });

        if (drugs.length === 0) {
            log('⚠️ No drugs found in the table.');
            return;
        }

        log(`
--- Translation Samples (Total: ${drugs.length}) ---
`);
        drugs.forEach(drug => {
            const original = drug.genericName || 'N/A';
            const translated = drug.genericNameFa || 'N/A';
            log(`Original:   ${original}`);
            log(`Translated: ${translated}`);
            log('---');
        });

    } catch (error) {
        log(`❌ ERROR: ${error.message}`);
        console.error(error);
    } finally {
        await sequelize.close();
        log(`
🔚 Review finished.`);
    }
}

reviewTranslations();
