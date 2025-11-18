require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');

// کلیدواژه‌های گسترده‌تر برای شکل دارویی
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
  { label: 'Patch', keys: ['patch', 'پچ', 'چسب'] },
  { label: 'Solution', keys: ['solution', 'محلول'] },
  { label: 'Suspension', keys: ['suspension', 'سوسپانسیون'] },
  { label: 'Powder', keys: ['powder', 'granule', 'پودر', 'گرانول'] },
  { label: 'Lotion', keys: ['lotion', 'لوسیون'] },
  { label: 'Foam', keys: ['foam', 'فوم'] },
  { label: 'Emulsion', keys: ['emulsion', 'امولسیون'] },
  { label: 'Enema', keys: ['enema', 'انما'] },
];

// کلیدواژه‌های گسترده‌تر برای روش مصرف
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
  for (const route of ROUTES) {
    if (route.keys.some(k => t.includes(k))) return route.label;
  }
  return null;
}

async function main() {
  console.log('Finding all records to re-classify...');
  const allDrugs = await IranDrug.findAll({
    attributes: ['id','genericName','brandName','genericNameFa','brandNameFa','dosageForm','administrationRoute'],
    order: [['id','ASC']],
  });

  console.log('Total records to process:', allDrugs.length);
  let updatedDf = 0;
  let updatedRt = 0;
  for (const d of allDrugs) {
    const parts = [d.genericName, d.brandName, d.genericNameFa, d.brandNameFa].filter(Boolean);
    const text = parts.join(' ');
    
    // همیشه طبقه‌بندی مسیر را از نو انجام بده، با اولویت کلمات کلیدی
    let rt = classifyRoute(text);
    let df = classifyDosageForm(text);

    // اگر طبقه‌بندی جدید با مقدار فعلی متفاوت بود، به‌روزرسانی کن
    if ((df && df !== d.dosageForm) || (rt && rt !== d.administrationRoute)) {
      try {
        const newDosageForm = df || d.dosageForm;
        const newAdminRoute = rt || d.administrationRoute;

        if (newDosageForm !== d.dosageForm || newAdminRoute !== d.administrationRoute) {
            await IranDrug.update({
              dosageForm: newDosageForm,
              administrationRoute: newAdminRoute,
            }, { where: { id: d.id } });

            if (newDosageForm !== d.dosageForm) updatedDf++;
            if (newAdminRoute !== d.administrationRoute) updatedRt++;
        }
      } catch (e) {
        console.warn('Update failed for id', d.id, e.message);
      }
    }
  }

  console.log('Updated dosageForm count:', updatedDf);
  console.log('Updated administrationRoute count:', updatedRt);
  console.log('Done.');
}

main().catch(err => {
  console.error('fill_missing_classification error:', err);
  process.exit(1);
});