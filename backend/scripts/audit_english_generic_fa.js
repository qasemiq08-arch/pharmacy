require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const fs = require('fs');
const path = require('path');
const { sequelize } = require('../config/db');
const IranDrug = require('../models/IranDrug');

function stripIsotopePrefix(s) {
  return (s || '').replace(/^\(\s*\d+\s*[A-Za-z]+\s*\)\s*/, '').trim();
}

function stripDoseUnits(s) {
  return (s || '')
    // fractions like 20 mg/1mL
    .replace(/\b\d+\s*(mcg|mg|g)\s*\/\s*\d+\s*(mL|ml|l|L)\b/gi, ' ')
    // number+unit like 250 mg, 10 mCi, 240 mL, 500 IU
    .replace(/\b\d+\s*(mcg|mg|g|mci|iu|ml|mL|l|L)\b/gi, ' ')
    // compacted units already joined (250mg, 10mCi)
    .replace(/\b\d+(mcg|mg|g|mci|iu|ml|mL|l|L)\b/gi, ' ')
    .replace(/[\,]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function run() {
  const outPath = path.join(__dirname, 'audit_english_report.csv');
  const out = fs.createWriteStream(outPath, { flags: 'w' });
  out.write('id,genericCode,genericName,genericNameFa,reason\n');
  let flagged = 0;

  try {
    await sequelize.authenticate();
    const pageSize = 1000;
    let offset = 0;
    while (true) {
      const rows = await IranDrug.findAll({ limit: pageSize, offset, order: [['id', 'ASC']] });
      if (rows.length === 0) break;

      for (const row of rows) {
        const fa = row.genericNameFa || '';
        let s = stripIsotopePrefix(fa);
        s = stripDoseUnits(s);

        const englishFormTerms = /(injection|tablet|capsule|syrup|cream|ointment|solution|suspension|spray|drops|parenteral|oral|nasal|ophthalmic|topical|intravenous|intramuscular|subcutaneous)/i;
        const hasEnglishTerms = englishFormTerms.test(s);
        const hasLatinLetters = /[A-Za-z]/.test(s);

        if (hasEnglishTerms || hasLatinLetters) {
          const reason = hasEnglishTerms ? 'english_form_terms' : 'latin_letters';
          const safe = (x) => (`${x || ''}`.replace(/[\n\r]+/g, ' ').replace(/[",]/g, ' ').trim());
          out.write(`${row.id},${safe(row.genericCode)},"${safe(row.genericName)}","${safe(row.genericNameFa)}",${reason}\n`);
          flagged++;
        }
      }
      offset += rows.length;
      if (offset % 5000 === 0) {
        console.log(`⏩ Audited ${offset} rows`);
      }
    }
  } catch (err) {
    console.error('❌ Audit error:', err.stack || err.message);
  } finally {
    await sequelize.close();
    out.end();
    console.log(`✅ Audit finished. Flagged rows: ${flagged}. Report: ${outPath}`);
  }
}

run();

