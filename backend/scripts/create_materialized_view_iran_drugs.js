// Creates a materialized view to accelerate multi-field text search on IranDrugs
// Includes a combined search_text and a tsvector with a GIN index
const { sequelize } = require('../config/db');

async function run() {
  try {
    console.log('Ensuring pg_trgm extension…');
    await sequelize.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);

    console.log('Creating materialized view iran_drugs_search_mv if not exists…');
    await sequelize.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS iran_drugs_search_mv AS
      SELECT
        id,
        "genericCode",
        "genericName",
        "genericNameFa",
        "brandName",
        "brandNameFa",
        "dosageForm",
        "administrationRoute",
        "supplier",
        lower(
          coalesce("genericName", '') || ' ' || coalesce("genericNameFa", '') || ' ' ||
          coalesce("brandName", '') || ' ' || coalesce("brandNameFa", '') || ' ' ||
          coalesce("supplier", '') || ' ' || coalesce("dosageForm", '') || ' ' ||
          coalesce("administrationRoute", '')
        ) AS search_text,
        to_tsvector('simple',
          coalesce("genericName", '') || ' ' || coalesce("genericNameFa", '') || ' ' ||
          coalesce("brandName", '') || ' ' || coalesce("brandNameFa", '') || ' ' ||
          coalesce("supplier", '') || ' ' || coalesce("dosageForm", '') || ' ' ||
          coalesce("administrationRoute", '')
        ) AS tsv
      FROM "IranDrugs";
    `);

    console.log('Creating indexes on materialized view…');
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS iran_drugs_mv_gin_tsv ON iran_drugs_search_mv USING GIN (tsv);
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS iran_drugs_mv_gin_trgm_search_text ON iran_drugs_search_mv USING GIN (search_text gin_trgm_ops);
    `);

    console.log('Done. Use REFRESH MATERIALIZED VIEW iran_drugs_search_mv to update.');
  } catch (err) {
    console.error('Error creating materialized view/indexes:', err);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

run();

