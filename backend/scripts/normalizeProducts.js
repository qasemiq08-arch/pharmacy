// Script: normalizeProducts.js
// Purpose: Normalize and enrich existing Product records using standardized Iranian generic drugs data
// Matching strategy: ircCode > exact name match (fa/en) > fuzzy name similarity

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { connectDB } = require('../config/db');
const Product = require('../models/Product');

// Load environment variables so connectDB can read MONGO_URI
dotenv.config({ path: path.join(__dirname, '..', 'config', 'config.env') });

// Optional dependency: string-similarity (installed separately)
let stringSimilarity = null;
try {
  stringSimilarity = require('string-similarity');
} catch (e) {
  console.warn('[normalizeProducts] Warning: string-similarity not installed. Fuzzy matching disabled.');
}

// Keywords to identify non-drug items (cosmetics, health products, etc.)
const NON_DRUG_KEYWORDS = [
  'شامپو', 'لوسیون', 'کرم', 'ژل', 'ماسک', 'سرم',
  'ضدآفتاب', 'مرطوب', 'آبرسان', 'پاک کننده',
  'صابون', 'خمیردندان', 'مسواک', 'نخ دندان',
  'عطر', 'ادکلن', 'بادی اسپلش',
  'مکمل', 'ویتامین', 'پروتئین', 'غذایی',
  'تجهیزات', 'پزشکی', 'فشارسنج', 'تست قند',
  'shampoo', 'lotion', 'cream', 'gel', 'mask', 'serum',
  'sunscreen', 'moisturizer', 'cleanser',
  'soap', 'toothpaste', 'toothbrush', 'dental floss',
  'perfume', 'cologne', 'body splash',
  'supplement', 'vitamin', 'protein',
  'medical', 'equipment'
];

const DRUGS_JSON_PATH = path.join(__dirname, 'drugs.json');

function normalizeText(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, '') // remove Arabic/Persian diacritics
    .replace(/[^\p{L}\p{N}\s]/gu, ' ') // keep letters/numbers/spaces only
    .replace(/\s+/g, ' ') // collapse spaces
    .trim();
}

function buildIndex(drugs) {
  const byIrc = new Map();
  const byFa = new Map();
  const byEn = new Map();
  for (const d of drugs) {
    if (d.ircCode) byIrc.set(String(d.ircCode).trim(), d);
    const fa = normalizeText(d.name);
    const en = normalizeText(d.englishName);
    if (fa) byFa.set(fa, d);
    if (en) byEn.set(en, d);
  }
  return { byIrc, byFa, byEn };
}

function bestFuzzyMatch(query, candidates) {
  if (!stringSimilarity) return null;
  const result = stringSimilarity.findBestMatch(query, candidates);
  const best = result.bestMatch;
  if (best.rating >= 0.86) {
    return best.target;
  }
  return null;
}

function enrichFields(product, source) {
  const updates = {};
  // Only overwrite when source has value
  const map = {
    name: 'name',
    englishName: 'englishName',
    genericName: 'genericName',
    ircCode: 'ircCode',
    dosage: 'dosage',
    form: 'form',
    packaging: 'packaging',
    manufacturer: 'manufacturer',
    purchasePrice: 'purchasePrice',
    sellingPrice: 'sellingPrice',
    category: 'category',
    supplier: 'supplier',
    description: 'description'
  };
  for (const [pField, sField] of Object.entries(map)) {
    const val = source[sField];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      updates[pField] = val;
    }
  }
  return updates;
}

async function run() {
  try {
    await connectDB();
    console.log('[normalizeProducts] Connected to MongoDB');

    if (!fs.existsSync(DRUGS_JSON_PATH)) {
      throw new Error(`drugs.json not found at ${DRUGS_JSON_PATH}`);
    }

    const raw = fs.readFileSync(DRUGS_JSON_PATH, 'utf-8');
    const drugs = JSON.parse(raw);
    const { byIrc, byFa, byEn } = buildIndex(drugs);
    console.log(`[normalizeProducts] Loaded ${drugs.length} standard drug entries`);

    const cursor = Product.find({}).cursor();
    let processed = 0;
    let updated = 0;
    const unmatched = [];

  for await (const prod of cursor) {
    processed++;
    let source = null;
    let updates = {};

    // Determine if the product is a drug
    const name = (prod.name || '').toLowerCase();
    const category = (prod.category || '').toLowerCase();
    const isDrug = !NON_DRUG_KEYWORDS.some(keyword => name.includes(keyword) || category.includes(keyword));

    // 1) IRC code direct match
    if (prod.ircCode) {
        const s = byIrc.get(String(prod.ircCode).trim());
        if (s) source = s;
    }

    // 2) Exact FA/EN name match
    if (!source) {
        const fa = normalizeText(prod.name);
        const en = normalizeText(prod.englishName);
        if (fa && byFa.has(fa)) source = byFa.get(fa);
        else if (en && byEn.has(en)) source = byEn.get(en);
    }

    // 3) Fuzzy FA/EN match
    if (!source && stringSimilarity) {
        const fa = normalizeText(prod.name);
        const en = normalizeText(prod.englishName);
        const faKeys = Array.from(byFa.keys());
        const enKeys = Array.from(byEn.keys());
        let key = null;
        if (fa) key = bestFuzzyMatch(fa, faKeys);
        if (!key && en) key = bestFuzzyMatch(en, enKeys);
        if (key) {
            source = byFa.get(key) || byEn.get(key);
        }
    }

    if (source) {
        updates = enrichFields(prod, source);
    } else {
        // Heuristic enrichment from existing fields when no standard source match is found
        const heuristicUpdates = {};

        // genericName: prefer englishName; else strip numerals/units from name
        if (!prod.genericName) {
            const en = (prod.englishName || '').trim();
            if (en) {
                heuristicUpdates.genericName = en;
            } else if (prod.name) {
                const base = normalizeText(prod.name).replace(/\b(قرص|کپسول|آمپول|شربت|پماد|کرم|ژل|رانیتیدین|سدیم|پتاسیم)\b/g, '').trim();
                heuristicUpdates.genericName = base || prod.name;
            }
        }

        // form: from dosageForms or keywords in name
        if (!prod.form) {
            if (Array.isArray(prod.dosageForms) && prod.dosageForms.length > 0) {
                heuristicUpdates.form = prod.dosageForms[0];
            } else if (prod.name) {
                const n = prod.name;
                if (/قرص/.test(n)) heuristicUpdates.form = 'Tablet';
                else if (/کپسول/.test(n)) heuristicUpdates.form = 'Capsule';
                else if (/آمپول/.test(n)) heuristicUpdates.form = 'Ampoule';
                else if (/شربت/.test(n)) heuristicUpdates.form = 'Syrup';
            }
        }

        // dosage: extract numerals with mg/ml/g if present; else number -> mg
        if (!prod.dosage && prod.name) {
            const n = prod.name;
            const match = n.match(/(\d+[.,]?\d*)\s*(mg|میلی\s*گرم|گرم|g|ml|میلی\s*لیتر|cc|میلی\s*گرم\/میلی\s*لیتر)/i);
            if (match) {
                const val = match[1];
                const unit = match[2];
                heuristicUpdates.dosage = `${val} ${unit}`;
            } else {
                const num = n.match(/\b(\d{1,4})\b/);
                if (num) {
                    heuristicUpdates.dosage = `${num[1]} mg`;
                }
            }
        }
        updates = heuristicUpdates;
    }

    // Always include the isDrug classification in the update payload
    updates.isDrug = isDrug;

    // Compare with existing data to prevent redundant writes
    const finalUpdates = {};
    for (const key in updates) {
        if (prod[key] !== updates[key]) {
            finalUpdates[key] = updates[key];
        }
    }

    // Ensure isDrug is updated if it has changed from the default or a previous value
    if (prod.isDrug !== isDrug) {
        finalUpdates.isDrug = isDrug;
    }

    if (Object.keys(finalUpdates).length > 0) {
        await Product.updateOne({ _id: prod._id }, { $set: finalUpdates });
        updated++;
    } else if (!source) {
        // If no source was found and no updates were made, consider it unmatched
        unmatched.push({ id: prod._id.toString(), name: prod.name, englishName: prod.englishName });
    }
}

    console.log(`[normalizeProducts] Processed: ${processed}, Updated: ${updated}, Unmatched: ${unmatched.length}`);
    if (unmatched.length > 0) {
      const sample = unmatched.slice(0, 10);
      console.log('[normalizeProducts] Sample unmatched:', sample);
    }
  } catch (err) {
    console.error('[normalizeProducts] Error:', err);
  } finally {
    await mongoose.connection.close();
    console.log('[normalizeProducts] Disconnected from MongoDB');
  }
}

run();
