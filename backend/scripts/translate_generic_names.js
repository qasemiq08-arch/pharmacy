require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const fs = require('fs');
const path = require('path');
const { sequelize } = require('../config/db');
const IranDrug = require('../models/IranDrug');

const logPath = path.join(__dirname, 'translate_log.txt');
const logStream = fs.createWriteStream(logPath, { flags: 'w' });
const log = (msg) => {
  console.log(msg);
  logStream.write(`${new Date().toISOString()} - ${msg}\n`);
};

function hasPersian(text) {
  return /[\u0600-\u06FF]/.test(text || '');
}

// Dictionaries for structured conversion
const FORM_MAP = [
  { re: /\binjection\b/gi, fa: 'آمپول' },
  { re: /\bsolution\b/gi, fa: 'محلول' },
  { re: /\bsyrup\b/gi, fa: 'شربت' },
  { re: /\btablet\b/gi, fa: 'قرص' },
  { re: /\bcapsule\b/gi, fa: 'کپسول' },
  { re: /\bointment\b/gi, fa: 'پماد' },
  { re: /\bcream\b/gi, fa: 'کرم' },
  { re: /\bdrops\b/gi, fa: 'قطره' },
  { re: /\bspray\b/gi, fa: 'اسپری' },
  { re: /\bsuspension\b/gi, fa: 'سوسپانسیون' },
];

const ROUTE_MAP = [
  { re: /\bnasal\b/gi, fa: 'بینی' },
  { re: /\bophthalmic\b/gi, fa: 'چشمی' },
  { re: /\boral\b/gi, fa: 'خوراکی' },
  { re: /\btopical\b/gi, fa: 'موضعی' },
  { re: /\bintravenous\b/gi, fa: 'وریدی' },
  { re: /\bintramuscular\b/gi, fa: 'عضلانی' },
  { re: /\bsubcutaneous\b/gi, fa: 'زیرجلدی' },
  { re: /\bparenteral\b/gi, fa: 'تزریقی' },
];

const CHEMICAL_MAP = [
  { re: /\bacetate\b/gi, fa: 'استات' },
  { re: /\bsulfate\b/gi, fa: 'سولفات' },
  { re: /\bhydrochloride\b/gi, fa: 'هیدروکلراید' },
  { re: /\bnitrate\b/gi, fa: 'نیترات' },
  { re: /\bphosphate\b/gi, fa: 'فسفات' },
  { re: /\bsodium\b/gi, fa: 'سدیم' },
  { re: /\bpotassium\b/gi, fa: 'پتاسیم' },
];

// Official transliteration mappings for generic names (expandable)
const NAME_MAP = {
  'ABIRATERONE': 'آبیراترون',
  'FLUDEOXYGLUCOSE': 'فلودئوکسی‌گلوکز',
  'ABACAVIR': 'آباکاویر',
  // Common actives (expandable)
  'ACETAMINOPHEN': 'استامینوفن',
  'CAFFEINE': 'کافئین',
  'IBUPROFEN': 'ایبوپروفن',
  'CODEINE': 'کدئین',
  'CHLORPHENIRAMINE': 'کلرفنیرامین',
  'VITAMIN': 'ویتامین',
  'VITAMIN C': 'ویتامین سی',
  'ASA': 'آسپرین',
  'ABATACEPT': 'اباتاسپت',
  'ABEMACICLIB': 'ابماسی‌کلیب',
  'ACAMPROSATE': 'آکامپروسیت',
  'ACARBOSE': 'آکاربوز',
  // User-specified critical corrections
  'DEXTROMETHORPHAN': 'دکسترومتورفان',
  'PHENYLEPHRINE': 'فنیل‌افرین',
  'DIPHENHYDRAMINE': 'دیفن‌هیدرامین',
  'GUAIFENESIN': 'گایافنزین',
  'PSEUDOEPHEDRINE': 'پسودوافدرین',
  'ASCORBIC ACID': 'اسید آسکوربیک',
};

// Descriptor phrases (release, preparation)
const DESCRIPTOR_MAP = [
  { re: /\bdelayed\s+release\b/gi, fa: 'رهش تاخیری' },
  { re: /\bextended\s+release\b/gi, fa: 'رهش طولانی' },
  { re: /\bcontrolled\s+release\b/gi, fa: 'رهش کنترل‌شده' },
  { re: /\bpowder\s+for\s+solution\b/gi, fa: 'پودر برای محلول' },
];

function normalizeFa(text) {
  return (text || '')
    .replace(/\u064A/g, 'ی') // Arabic Yeh to Persian Yeh
    .replace(/\u0643/g, 'ک') // Arabic Kaf to Persian Kaf
    .replace(/\s{2,}/g, ' ') // collapse spaces
    .trim();
}

function joinNumberUnit(str) {
  // Join patterns like "250 mg" -> "250mg", preserve original unit case
  return (str || '').replace(/(\d+)\s*(mcg|mg|g|mci|iu|ml|mL|l|L)\b/g, (m, num, unit) => `${num}${unit}`);
}

function transliterateToPersian(input) {
  const s = (input || '').trim();
  if (!s) return '';
  const upper = s.toUpperCase();
  if (NAME_MAP[upper]) return NAME_MAP[upper];
  // Digraphs and common sequences
  let t = upper
    .replace(/GLUCOSE/g, 'گلوکز')
    .replace(/PH/g, 'ف')
    .replace(/TH/g, 'ت')
    .replace(/CH/g, 'چ')
    .replace(/SH/g, 'ش')
    .replace(/KH/g, 'خ')
    .replace(/CK/g, 'ک')
    .replace(/QU/g, 'کو')
    .replace(/OO/g, 'و')
    .replace(/EE/g, 'ی')
    .replace(/AI/g, 'ای')
    .replace(/AU/g, 'او')
    .replace(/OU/g, 'او');
  // Single letters map (approximate)
  const map = {
    A: 'ا', B: 'ب', C: 'ک', D: 'د', E: 'ه', F: 'ف', G: 'گ', H: 'ه', I: 'ی', J: 'ج', K: 'ک', L: 'ل', M: 'م', N: 'ن', O: 'و', P: 'پ', Q: 'ک', R: 'ر', S: 'س', T: 'ت', U: 'و', V: 'و', W: 'و', X: 'کس', Y: 'ی', Z: 'ز'
  };
  let out = '';
  for (const ch of t) {
    out += map[ch] || ch;
  }
  return normalizeFa(out.replace(/\s{2,}/g, ' '));
}

function extractAndTranslateParts(en) {
  if (!en) return '';
  let s = en.trim();
  // Extract leading isotope/prefix like (18F) to preserve it separately
  let prefix = '';
  const iso = s.match(/^\(\s*\d+\s*[A-Za-z]+\s*\)\s*/);
  if (iso) {
    prefix = iso[0].trim();
    s = s.slice(iso[0].length).trim();
  }

  // Convert (AS ...) to Persian phrasing if present
  const hasAsForm = /\(\s*AS\s+/i.test(s);
  const asMatch = s.match(/\(\s*AS\s+([A-Za-z]+)\s*\)/i);
  const asChemicalEn = asMatch ? asMatch[1] : '';
  // Remove entire (AS <chemical>) segment; it will be reconstructed later as Persian '(به‌صورت <chemicalFa>)'
  s = s.replace(/\(\s*AS\s+[A-Za-z]+\s*\)/gi, ' ').replace(/\s{2,}/g, ' ').trim();

  // Descriptor phrases: collect and remove for later placement
  const descriptors = [];
  for (const { re, fa } of DESCRIPTOR_MAP) {
    if (re.test(s)) {
      descriptors.push(fa);
      s = s.replace(re, ' ').replace(/\s{2,}/g, ' ').trim();
    }
  }

  // Dose: capture sequences of number+unit with optional slashes and normalize units in place
  const doseParts = [];
  s = s.replace(/((\d+(?:\.\d+)?)\s*(mcg|mg|g|mci|iu|ml|mL|l|L))(\s*\/\s*(\d+(?:\.\d+)?)\s*(mcg|mg|g|mci|iu|ml|mL|l|L))*/gi, (m) => {
    const normalized = m.replace(/(\d+(?:\.\d+)?)\s*(mcg|mg|g|mci|iu|ml|mL|l|L)/gi, (mm, n, u) => `${n}${u}`);
    doseParts.push(normalized);
    return ' ';
  }).replace(/[\,]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  const dose = doseParts.join(' ').trim();

  // Route: collect all, then choose by priority
  const routeFound = new Set();
  for (const { re, fa } of ROUTE_MAP) {
    if (re.test(s)) {
      routeFound.add(fa);
      s = s.replace(re, ' ').replace(/\s{2,}/g, ' ').trim();
    }
  }
  const ROUTE_PRIORITY = ['چشمی', 'بینی', 'خوراکی', 'موضعی', 'وریدی', 'عضلانی', 'زیرجلدی', 'تزریقی'];
  const routeFa = ROUTE_PRIORITY.find(r => routeFound.has(r)) || '';

  // Form: collect all, then choose by priority (prefer "محلول" over "آمپول" when both present)
  const formFound = new Set();
  for (const { re, fa } of FORM_MAP) {
    if (re.test(s)) {
      formFound.add(fa);
      s = s.replace(re, ' ').replace(/\s{2,}/g, ' ').trim();
    }
  }
  const FORM_PRIORITY = ['محلول', 'قرص', 'کپسول', 'سوسپانسیون', 'شربت', 'آمپول', 'پماد', 'کرم', 'قطره', 'اسپری'];
  const formFa = FORM_PRIORITY.find(f => formFound.has(f)) || '';

  // Chemical form
  let chemicalFa = '';
  for (const { re, fa } of CHEMICAL_MAP) {
    if (re.test(s)) {
      chemicalFa = fa;
      s = s.replace(re, ' ').replace(/\s{2,}/g, ' ').trim();
      break;
    }
  }

  // Ensure no stray parentheses remain in the name area (prefix is already extracted separately)
  s = s.replace(/\(\s*\)/g, ' ').replace(/\)/g, ' ').replace(/\s{2,}/g, ' ').trim();

  // Remaining is the generic name
  let nameEn = s.trim().replace(/[\,]/g, ' ').replace(/\s{2,}/g, ' ');
  // Multi-ingredient support (e.g., ACETAMINOPHEN / CAFFEINE / ASA)
  const ingredientTokens = nameEn.split(/\s*\/\s*/).map(t => t.trim()).filter(Boolean);
  const nameFaTokens = ingredientTokens.map(tok => {
    const up = tok.toUpperCase();
    if (NAME_MAP[up]) return NAME_MAP[up];
    const words = tok.split(/\s+/).filter(Boolean);
    const faWords = words.map(w => (NAME_MAP[w.toUpperCase()] || transliterateToPersian(w)));
    return normalizeFa(faWords.join(' '));
  });
  const nameFa = normalizeFa(nameFaTokens.join(' / '));

  // Rebuild in order: name + chemical + form + route + dose
  // Map AS chemical if present
  let asChemicalFa = '';
  if (asChemicalEn) {
    for (const { re, fa } of CHEMICAL_MAP) {
      if (re.test(asChemicalEn)) {
        asChemicalFa = fa;
        break;
      }
    }
  }
  const asPhrase = hasAsForm && (asChemicalFa || chemicalFa) ? `(به‌صورت ${asChemicalFa || chemicalFa})` : '';
  const parts = [prefix, nameFa, asPhrase || chemicalFa, ...descriptors, formFa, routeFa, dose].filter(Boolean);
  return normalizeFa(parts.join(' '));
}

function needsUpdate(en, fa) {
  const hasFa = hasPersian(fa);
  const hasLatin = /[A-Za-z]/.test(fa || '');
  const englishTermsRemain = /(injection|tablet|capsule|syrup|cream|ointment|solution|suspension|spray|drops)/i.test(fa || '');
  // If Persian unit words exist (e.g., میلی‌گرم، میلی‌لیتر، لیتر، گرم، واحد بین‌المللی، میلی‌کوری)،
  // mark for update to enforce the approved template that keeps units in Latin attached to numbers.
  const hasPersianUnits = /(میلی‌\s*گرم|میلی‌?گرم|گرم|میلی‌\s*لیتر|میلی‌?لیتر|لیتر|واحد\s*بین‌المللی|میلی‌\s*کوری|میلی‌?کوری)/.test(fa || '');
  if (!fa) return true;
  if (!hasFa) return true; // no Persian letters at all
  if (hasLatin) return true; // mixed or leftover latin
  if ((fa || '').trim() === (en || '').trim()) return true; // unchanged
  if (englishTermsRemain) return true; // leftover english form words
  if (hasPersianUnits) return true; // convert Persian unit words to Latin units for consistency
  return false;
}

async function run() {
  try {
    log('🚀 Starting translation population for IranDrugs.genericNameFa ...');
    await sequelize.authenticate();
    log('✅ Database connection OK');

    const pageSize = 1000;
    let offset = 0;
    let total = 0;
    let copied = 0;
    let translated = 0;
    let overwritten = 0;
    let unchanged = 0;

    while (true) {
      const rows = await IranDrug.findAll({ limit: pageSize, offset, order: [['id', 'ASC']] });
      if (rows.length === 0) break;

      for (const row of rows) {
        const en = row.genericName || '';
        let fa = row.genericNameFa || '';

        if (!fa || needsUpdate(en, fa)) {
          if (hasPersian(en)) {
            fa = en; // already Persian
            copied++;
          } else {
            fa = extractAndTranslateParts(en);
            translated++;
          }
          // Update only when we have a non-empty result
          if (fa && fa !== row.genericNameFa) {
            await IranDrug.update({ genericNameFa: fa }, { where: { id: row.id } });
            if (row.genericNameFa) overwritten++;
          } else {
            unchanged++;
          }
        }
        total++;
      }
      offset += rows.length;
      if (offset % 5000 === 0) {
        log(`⏩ Progress: processed ${offset} rows`);
      }
    }

    log('\n🎉 === TRANSLATION SUMMARY ===');
    log(`📊 Total processed: ${total}`);
    log(`✅ Copied existing Persian: ${copied}`);
    log(`📝 Heuristic translated: ${translated}`);
    log(`✍️ Overwritten existing: ${overwritten}`);
    log(`⏭️ Unchanged: ${unchanged}`);
  } catch (err) {
    log(`❌ Translation error: ${err.stack || err.message}`);
  } finally {
    await sequelize.close();
    log('🔚 Translation finished.');
    logStream.end();
  }
}

run();
