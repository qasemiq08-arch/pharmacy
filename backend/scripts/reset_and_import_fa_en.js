const path = require('path');
const xlsx = require('xlsx');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../config/config.env'), override: true });

const { sequelize } = require('../config/db');
const IranDrug = require('../models/IranDrug');

const EXCEL_PATH = 'C:\\Users\\salam\\Documents\\trae_projects\\pharmacy\\backend\\scripts\\Iran_pharma_fa_en.xlsx';

function getColumnIndex(headers, patterns) {
  for (const pattern of patterns) {
    const idx = headers.findIndex(h => typeof h === 'string' && pattern.test(h));
    if (idx !== -1) return idx;
  }
  return -1;
}

async function main() {
  console.log('🚀 شروع فرآیند حذف و واردسازی از فایل fa_en...');
  try {
    await sequelize.authenticate();
    console.log('✅ اتصال به دیتابیس برقرار شد.');

    // Purge table
    await IranDrug.destroy({ where: {}, truncate: true, restartIdentity: true });
    console.log('🧹 همه رکوردهای جدول IranDrug حذف شدند و شناسه‌ها ریست شدند.');

    // Read Excel
    console.log('📖 خواندن فایل اکسل:', EXCEL_PATH);
    const wb = xlsx.readFile(EXCEL_PATH);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    const headers = data[0] || [];
    console.log('🔎 هدرها:', headers);

    // Determine column indices (support Persian and English header variants)
    const idxGenericCode = getColumnIndex(headers, [/کد\s*ژنریک/i, /generic[_\s-]*code/i, /^code$/i]);
    const idxGenericNameEn = getColumnIndex(headers, [/^\s*نام\s*ژنریک$/i, /generic[_\s-]*name\s*en/i, /^generic\s*name$/i]);
    const idxGenericNameFa = getColumnIndex(headers, [/نام\s*ژنریک.*فارسی/i, /generic[_\s-]*name\s*fa/i]);
    const idxBrandNameEn = getColumnIndex(headers, [/^\s*نام\s*برند$/i, /brand[_\s-]*name\s*en/i, /^brand\s*name$/i]);
    const idxBrandNameFa = getColumnIndex(headers, [/^\s*نام\s*تجاری$/i, /brand[_\s-]*name\s*fa/i]);
    const idxDosageForm = getColumnIndex(headers, [/^\s*شکل\s*دارویی$/i, /dosage[_\s-]*form/i]);
    const idxRoute = getColumnIndex(headers, [/^\s*روش\s*مصرف$/i, /administration[_\s-]*route/i, /route/i]);
    const idxSupplier = getColumnIndex(headers, [/^\s*نام\s*شرکت\s*تامین\s*کننده$/i, /manufacturer[_\s-]*en/i, /supplier/i]);

    let inserted = 0;
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const payload = {
        genericCode: idxGenericCode >= 0 ? (row[idxGenericCode] ?? '') : '',
        genericName: idxGenericNameEn >= 0 ? (row[idxGenericNameEn] ?? '') : '',
        genericNameFa: idxGenericNameFa >= 0 ? (row[idxGenericNameFa] ?? '') : '',
        brandName: idxBrandNameEn >= 0 ? (row[idxBrandNameEn] ?? '') : '',
        brandNameFa: idxBrandNameFa >= 0 ? (row[idxBrandNameFa] ?? '') : '',
        dosageForm: idxDosageForm >= 0 ? (row[idxDosageForm] ?? '') : '',
        administrationRoute: idxRoute >= 0 ? (row[idxRoute] ?? '') : '',
        supplier: idxSupplier >= 0 ? (row[idxSupplier] ?? '') : '',
      };

      // Require at least genericName or brandName to avoid empty rows
      if (!payload.genericName && !payload.brandName && !payload.brandNameFa) continue;

      await IranDrug.create(payload);
      inserted++;
      if (inserted % 1000 === 0) {
        console.log(`✅ ${inserted} رکورد وارد شد...`);
      }
    }

    console.log('🎉 واردسازی تکمیل شد. تعداد رکوردهای وارد شده:', inserted);
  } catch (err) {
    console.error('❌ خطا در فرآیند واردسازی:', err);
  } finally {
    await sequelize.close();
  }
}

main();
