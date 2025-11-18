const { sequelize } = require('../config/db');

// Creates trigram indexes on frequently searched text columns to accelerate ILIKE '%term%' queries
// Requires Postgres with pg_trgm extension
async function createIndexes() {
  const table = '"IranDrugs"';
  const columns = [
    'genericName',
    'genericNameFa',
    'brandName',
    'brandNameFa',
    'supplier',
    'genericCode',
    'dosageForm',
    'administrationRoute',
  ];
  try {
    console.log('Ensuring pg_trgm extension...');
    await sequelize.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');

    for (const col of columns) {
      const idxName = `iran_drugs_${col}_trgm_idx`;
      const sql = `CREATE INDEX IF NOT EXISTS ${idxName} ON ${table} USING GIN (${col} gin_trgm_ops);`;
      console.log(`Creating index ${idxName}...`);
      await sequelize.query(sql);
    }
    console.log('All trigram indexes created or already exist.');
    process.exit(0);
  } catch (err) {
    console.error('Failed to create indexes:', err);
    process.exit(1);
  }
}

createIndexes();

