// Creates composite indexes on IranDrugs to accelerate multi-filter queries
// Note: For ILIKE searches, trigram indexes are preferred; these btree indexes help exact/equality filters.
const { sequelize } = require('../config/db');

async function run() {
  try {
    console.log('Creating composite indexes on IranDrugs…');
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS iran_drugs_comp_dosage_admin_supplier ON "IranDrugs" ("dosageForm", "administrationRoute", "supplier");
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS iran_drugs_comp_supplier_dosage ON "IranDrugs" ("supplier", "dosageForm");
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS iran_drugs_idx_generic_code ON "IranDrugs" ("genericCode");
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS iran_drugs_idx_id ON "IranDrugs" ("id");
    `);
    console.log('Composite indexes created.');
  } catch (err) {
    console.error('Error creating composite indexes:', err);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

run();

