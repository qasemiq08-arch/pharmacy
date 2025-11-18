require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const fs = require('fs');
const path = require('path');
const { sequelize } = require('../config/db');
const IranDrug = require('../models/IranDrug');

async function run() {
  const outPath = path.join(__dirname, 'audit_specific_generics.csv');
  const out = fs.createWriteStream(outPath, { flags: 'w' });
  out.write('id,genericCode,genericName,genericNameFa,expected,missing,match\n');

  const targets = [
    'DEXTROMETHORPHAN',
    'PHENYLEPHRINE',
    'DIPHENHYDRAMINE',
    'GUAIFENESIN',
    'PSEUDOEPHEDRINE',
    'ASCORBIC ACID',
  ];
  const expectedStrings = {
    'DEXTROMETHORPHAN': 'دکسترومتورفان',
    'PHENYLEPHRINE': 'فنیل‌افرین',
    'DIPHENHYDRAMINE': 'دیفن‌هیدرامین',
    'GUAIFENESIN': 'گایافنزین',
    'PSEUDOEPHEDRINE': 'پسودوافدرین',
    'ASCORBIC ACID': 'اسید آسکوربیک',
  };
  const expectedPatterns = Object.fromEntries(
    Object.entries(expectedStrings).map(([k, v]) => [k, new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))])
  );
  const toUpper = (s) => String(s || '').toUpperCase();
  const safe = (x) => (`${x || ''}`.replace(/["\n\r,]+/g, ' ').trim());
  let count = 0;
  try {
    await sequelize.authenticate();
    const pageSize = 1000;
    let offset = 0;
    while (true) {
      const rows = await IranDrug.findAll({ limit: pageSize, offset, order: [['id', 'ASC']] });
      if (rows.length === 0) break;
      for (const row of rows) {
        const en = toUpper(row.genericName);
        if (!en) continue;
        const presentTargets = targets.filter(t => en.includes(t));
        if (presentTargets.length === 0) continue;
        const fa = row.genericNameFa || '';
        const missing = [];
        for (const t of presentTargets) {
          const pat = expectedPatterns[t];
          if (pat && !pat.test(fa)) missing.push(expectedStrings[t]);
        }
        const match = missing.length === 0;
        out.write(`${row.id},${safe(row.genericCode)},"${safe(row.genericName)}","${safe(fa)}","${presentTargets.map(t=>expectedStrings[t]).join(' / ')}","${missing.join(' / ')}",${match ? 'OK' : 'MISMATCH'}\n`);
        count++;
      }
      offset += rows.length;
      if (offset % 5000 === 0) {
        console.log(`⏩ Scanned ${offset} rows`);
      }
    }
    console.log(`✅ Audit finished. Found ${count} target rows. Report: ${outPath}`);
  } catch (err) {
    console.error('❌ Audit error:', err.stack || err.message);
  } finally {
    await sequelize.close();
    out.end();
  }
}

run();
