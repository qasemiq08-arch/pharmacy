require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(process.env.PG_DATABASE, process.env.PG_USER, process.env.PG_PASSWORD, {
  host: process.env.PG_HOST,
  dialect: 'postgres',
});

async function addColumns() {
  try {
    await sequelize.authenticate();
    console.log('Connected to PostgreSQL');
    const qi = sequelize.getQueryInterface();

    const table = '"IranDrugs"';

    // Check existing columns
    const [columns] = await sequelize.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'IranDrugs'`);
    const existing = new Set(columns.map(c => c.column_name));

    if (!existing.has('dosageForm')) {
      console.log('Adding column dosageForm (TEXT)');
      await qi.addColumn('IranDrugs', 'dosageForm', { type: Sequelize.TEXT, allowNull: true });
    } else {
      console.log('Column dosageForm already exists');
    }

    if (!existing.has('administrationRoute')) {
      console.log('Adding column administrationRoute (TEXT)');
      await qi.addColumn('IranDrugs', 'administrationRoute', { type: Sequelize.TEXT, allowNull: true });
    } else {
      console.log('Column administrationRoute already exists');
    }

    console.log('Done.');
  } catch (err) {
    console.error('Error adding columns:', err);
  } finally {
    await sequelize.close();
  }
}

addColumns();

