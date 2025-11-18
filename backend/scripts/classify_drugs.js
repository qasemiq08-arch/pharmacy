require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const xlsx = require('xlsx');
const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');

const INPUT_XLSX = 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/scripts/Iran_pharma.xlsx';
const OUTPUT_XLSX = 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/scripts/Iran_pharma_classified.xlsx';

// تعریف کلیدواژه‌ها برای نگاشت به شکل دارویی
const DOSAGE_FORMS = [
  { label: 'Tablet', keys: ['tablet', 'tab', 'قرص'] },
  { label: 'Capsule', keys: ['capsule', 'cap', 'کپسول'] },
  { label: 'Syrup', keys: ['syrup', 'sirup', 'شربت'] },
  { label: 'Injection', keys: ['injection', 'inj', 'ampoule', 'vial', 'آمپول', 'تزریقی'] },
  { label: 'Ointment', keys: ['ointment', 'pomade', 'پماد'] },
  { label: 'Cream', keys: ['cream', 'کرم'] },
  { label: 'Gel', keys: ['gel', 'ژل'] },
  { label: 'Drop', keys: ['drop', 'eye drops', 'قطره'] },
  { label: 'Suppository', keys: ['suppository', 'supp', 'شیاف'] },
  { label: 'Spray', keys: ['spray', 'اسپری'] },
  { label: 'Patch', keys: ['patch', 'پچ'] },
  { label: 'Solution', keys: ['solution', 'محلول'] },
  { label: 'Suspension', keys: ['suspension', 'سوسپانسیون'] },
  { label: 'Powder', keys: ['powder', 'granule', 'پودر', 'گرانول'] },
];

// تعریف کلیدواژه‌ها برای نگاشت به روش مصرف
const ROUTES = [
  { label: 'Oral', keys: ['oral', 'po', 'by mouth', 'خوراکی'] },
  { label: 'Parenteral', keys: ['parenteral', 'inj', 'iv', 'im', 'sc', 'تزریقی'] },
  { label: 'Topical', keys: ['topical', 'dermal', 'skin', 'موضعی', 'پوستی'] },
  { label: 'Ophthalmic', keys: ['ophthalmic', 'eye', 'ocular', 'چشمی'] },
  { label: 'Otic', keys: ['otic', 'ear', 'گوشی'] },
  { label: 'Nasal', keys: ['nasal', 'بینی'] },
  { label: 'Inhalation', keys: ['inhalation', 'inhaler', 'استنشاقی'] },
  { label: 'Rectal', keys: ['rectal', 'رکتال'] },
  { label: 'Vaginal', keys: ['vaginal', 'واژینال'] },
  { label: 'Sublingual', keys: ['sublingual', 'buccal', 'زیرزبانی', 'بوکال'] },
];

function normalizeText(s) {
  return (s || '').toString().toLowerCase();
}

function classifyDosageForm(text) {
  const t = normalizeText(text);
  for (const df of DOSAGE_FORMS) {
    if (df.keys.some(k => t.includes(k))) return df.label;
  }
  return null;
}

function classifyRoute(text) {
  const t = normalizeText(text);
  for (const r of ROUTES) {
    if (r.keys.some(k => t.includes(k))) return r.label;
  }
  // قاعده ویژه: اگر Injection یافت شد ولی route نامشخص بود
  if (t.includes('injection') || t.includes('آمپول') || t.includes('تزریقی')) return 'Parenteral';
  return null;
}

function detectColumns(headerRow) {
  const headers = headerRow.map(h => normalizeText(h));
  const idx = {
    code: -1,
    generic: -1,
    brand: -1,
    supplier: -1,
  };
  headers.forEach((h, i) => {
    if (idx.code === -1 && (h.includes('genericcode') || h.includes('code') || h === '0')) idx.code = i;
    if (idx.generic === -1 && (h.includes('generic') || h.includes('name') || h.includes('نام ژنریک') || h === '1')) idx.generic = i;
    if (idx.brand === -1 && (h.includes('brand') || h.includes('trade') || h.includes('نام تجاری') || h === '2')) idx.brand = i;
    if (idx.supplier === -1 && (h.includes('supplier') || h.includes('manufacturer') || h.includes('company') || h === '3')) idx.supplier = i;
  });
  // پیش‌فرض‌ها
  if (idx.code === -1) idx.code = 0;
  if (idx.generic === -1) idx.generic = 1;
  if (idx.brand === -1) idx.brand = 2;
  if (idx.supplier === -1) idx.supplier = 3;
  return idx;
}

async function main() {
  console.log('Reading Excel:', INPUT_XLSX);
  const wb = xlsx.readFile(INPUT_XLSX);
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const aoa = xlsx.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!aoa.length) {
    console.error('Empty sheet');
    return;
  }
  const header = aoa[0];
  const idx = detectColumns(header);
  console.log('Detected columns:', idx);

  // افزودن سرستون‌های جدید
  const outHeader = [...header, 'DosageForm', 'AdministrationRoute'];
  const outRows = [outHeader];

  let classifiedCount = 0;
  let updatedDb = 0;

  for (let i = 1; i < aoa.length; i++) {
    const row = aoa[i];
    const code = (row[idx.code] || '').toString().trim();
    const generic = (row[idx.generic] || '').toString().trim();
    const brand = (row[idx.brand] || '').toString().trim();
    const supplier = (row[idx.supplier] || '').toString().trim();
    const text = `${generic} ${brand}`;

    const df = classifyDosageForm(text);
    const rt = classifyRoute(text);
    if (df || rt) classifiedCount++;

    // به‌روزرسانی پایگاه‌داده بر اساس genericCode یا نام ژنریک
    try {
      const where = code
        ? { genericCode: { [Op.eq]: code } }
        : { genericName: { [Op.eq]: generic } };
      const [affected] = await IranDrug.update(
        { dosageForm: df, administrationRoute: rt },
        { where }
      );
      updatedDb += affected;
    } catch (e) {
      console.warn('DB update error for code/name:', code || generic, e.message);
    }

    outRows.push([...row, df || '', rt || '']);
  }

  // نوشتن فایل خروجی اکسل
  const outWs = xlsx.utils.aoa_to_sheet(outRows);
  const outWb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(outWb, outWs, sheetName);
  xlsx.writeFile(outWb, OUTPUT_XLSX);

  console.log('Classified rows:', classifiedCount);
  console.log('DB updated rows:', updatedDb);
  console.log('Output written to:', OUTPUT_XLSX);
}

main().catch(err => {
  console.error('Classification script error:', err);
  process.exit(1);
});

