require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { sequelize } = require('../config/db');
const IranDrug = require('../models/IranDrug');

const LOG_PATH = path.join(__dirname, 'import_farsi_names_log.txt');
const logStream = fs.createWriteStream(LOG_PATH, { flags: 'w', encoding: 'utf8' });
const log = (msg) => { console.log(msg); logStream.write(`${new Date().toISOString()} - ${msg}\n`); };

function normalizeHeader(h) {
  return String(h || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function detectColumns(headers) {
  const idx = { code: -1, genericFa: -1, brandFa: -1, genericEn: -1, brandEn: -1 };
  headers.forEach((h, i) => {
    const s = normalizeHeader(h);
    if (/(code|کد|irc|irc code|generic code|کد ژنریک)/.test(s)) idx.code = i;
    if (/(نام ژنریک فارسی|generic fa|fa generic|نام عمومی فارسی|نام عمومی \(فارسی\))/.test(s)) idx.genericFa = i;
    if (/(نام تجاری فارسی|brand fa|fa brand|نام برند فارسی|نام تجاری \(فارسی\))/.test(s)) idx.brandFa = i;
    if (/(generic name|نام ژنریک)/.test(s) && idx.genericEn === -1) idx.genericEn = i;
    if (/(brand name|نام تجاری|نام برند)/.test(s) && idx.brandEn === -1) idx.brandEn = i;
  });
  return idx;
}

async function run() {
  const EXCEL_PATH = path.join(__dirname, 'Iran_pharma_farsi.xlsx');
  log('🚀 شروع ورود نام‌های فارسی از اکسل ...');
  log(`📄 فایل: ${EXCEL_PATH}`);
  try {
    await sequelize.authenticate();
    log('✅ اتصال دیتابیس برقرار شد');

    const wb = xlsx.readFile(EXCEL_PATH, { cellDates: false });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rows || rows.length === 0) throw new Error('Sheet خالی است');
    const headers = rows[0];
    log(`🗂️ تعداد ردیف‌ها: ${rows.length - 1}`);
    log(`🔤 ستون‌ها: ${headers.map(h => String(h)).join(' | ')}`);

    const idx = detectColumns(headers);
    // Fallback: اگر نسخه فارسی صراحتاً موجود نیست، ستون‌های عمومی را به‌عنوان فارسی در نظر بگیریم
    if (idx.genericFa === -1 && idx.genericEn !== -1) idx.genericFa = idx.genericEn;
    if (idx.brandFa === -1 && idx.brandEn !== -1) idx.brandFa = idx.brandEn;
    if (idx.code === -1) throw new Error('ستون کد ژنریک/IRC در فایل اکسل یافت نشد');
    if (idx.genericFa === -1 && idx.brandFa === -1) throw new Error('ستون‌های نام ژنریک فارسی یا نام تجاری فارسی یافت نشدند');

    const byCode = new Map();
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const code = (r[idx.code] || '').toString().trim();
      if (!code) continue;
      const genericFa = idx.genericFa !== -1 ? (r[idx.genericFa] || '').toString().trim() : '';
      const brandFa = idx.brandFa !== -1 ? (r[idx.brandFa] || '').toString().trim() : '';
      const genericEn = idx.genericEn !== -1 ? (r[idx.genericEn] || '').toString().trim() : '';
      const brandEn = idx.brandEn !== -1 ? (r[idx.brandEn] || '').toString().trim() : '';
      byCode.set(code, { genericFa, brandFa, genericEn, brandEn });
    }

    log(`📎 رکوردهای قابل استفاده بر اساس کد: ${byCode.size}`);

    let processed = 0;
    let updatedGeneric = 0;
    let updatedBrandFa = 0;
    let skippedNoCode = 0;
    const pageSize = 1000;
    let offset = 0;
    while (true) {
      const rowsDb = await IranDrug.findAll({ limit: pageSize, offset, order: [['id', 'ASC']] });
      if (rowsDb.length === 0) break;
      for (const row of rowsDb) {
        const code = (row.genericCode || '').toString().trim();
        if (!code || !byCode.has(code)) { skippedNoCode++; processed++; continue; }
        const entry = byCode.get(code);
        const next = {};
        if (entry.genericFa && (row.genericNameFa || '').toString().trim() !== entry.genericFa) { next.genericNameFa = entry.genericFa; updatedGeneric++; }
        if (entry.brandFa && (row.brandNameFa || '').toString().trim() !== entry.brandFa) { next.brandNameFa = entry.brandFa; updatedBrandFa++; }
        if (Object.keys(next).length > 0) {
          await IranDrug.update(next, { where: { id: row.id } });
        }
        processed++;
      }
      offset += rowsDb.length;
      if (offset % 5000 === 0) log(`⏩ پردازش ${offset} ردیف`);
    }

    log('\n🎉 === خلاصه ورود نام‌های فارسی ===');
    log(`📊 مجموع پردازش‌شده: ${processed}`);
    log(`📝 به‌روزرسانی نام ژنریک فارسی: ${updatedGeneric}`);
    log(`🏷️ به‌روزرسانی نام تجاری فارسی: ${updatedBrandFa}`);
    log(`⏭️ بدون تطبیق کد/فاقد کد: ${skippedNoCode}`);
    log('🔚 پایان ورود نام‌ها');
  } catch (err) {
    log(`❌ خطا: ${err.stack || err.message}`);
  } finally {
    await sequelize.close();
    logStream.end();
  }
}

run();
