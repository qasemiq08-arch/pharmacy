// Reset PostgreSQL tables and import drug list from Iran_pharma.xlsx into products
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '..', 'config', 'config.env'), override: true });

const XLSX = require('xlsx');
const { pool, initSchema } = require('../config/pg');

const EXCEL_PATH = path.join(__dirname, 'Iran_pharma.xlsx');

async function dropAllTables() {
  console.log('[reset] Dropping all PostgreSQL tables...');
  // Use CASCADE to handle FKs; order still provided for clarity
  const tables = [
    'purchase_order_items',
    'purchase_order_status_history',
    'purchase_orders',
    'return_items',
    'sale_items',
    'inventory_transactions',
    'returns',
    'transactions',
    'sales',
    'customers',
    'users',
    'products',
  ];
  for (const t of tables) {
    await pool.query(`DROP TABLE IF EXISTS ${t} CASCADE;`);
  }
  console.log('[reset] All tables dropped');
}

function parseFormOrDosageFromName(nameLike) {
  const v = String(nameLike || '').trim();
  if (!v) return { form: undefined, dosage: undefined };
  const dosageMatch = v.match(/(\d+[.,]?\d*)\s*(mg|میلی\s*گرم|گرم|g|ml|میلی\s*لیتر|cc|میلی\s*گرم\/میلی\s*لیتر)/i);
  if (dosageMatch) {
    return { form: undefined, dosage: `${dosageMatch[1]} ${dosageMatch[2]}` };
  }
  if (/قرص/i.test(v)) return { form: 'Tablet', dosage: undefined };
  if (/کپسول/i.test(v)) return { form: 'Capsule', dosage: undefined };
  if (/آمپول/i.test(v)) return { form: 'Ampoule', dosage: undefined };
  if (/شربت/i.test(v)) return { form: 'Syrup', dosage: undefined };
  if (/پماد/i.test(v)) return { form: 'Ointment', dosage: undefined };
  if (/cream/i.test(v)) return { form: 'Cream', dosage: undefined };
  if (/gel/i.test(v)) return { form: 'Gel', dosage: undefined };
  return { form: undefined, dosage: undefined };
}

async function importExcelToProducts() {
  console.log('[import] Reading Excel:', EXCEL_PATH);
  const wb = XLSX.readFile(EXCEL_PATH);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  console.log(`[import] Loaded ${rows.length} rows`);

  let inserted = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const colA = (row[0] || '').toString().trim(); // genericCode
    const colB = (row[1] || '').toString().trim(); // genericName
    const colC = (row[2] || '').toString().trim(); // brandName
    const colD = (row[3] || '').toString().trim(); // manufacturer

    if (!colA && !colB && !colC) continue; // skip empty
    if (/^(code|کد|generic|ژنریک)/i.test(colA) || /^(name|نام)/i.test(colB)) continue; // skip header-like rows

    const { form, dosage } = parseFormOrDosageFromName(colC || colB);
    const name = colC || colB || colA; // required name
    const description = `Imported from Iran_pharma.xlsx (row ${i + 1})`; 
    const supplier = colD || 'IranPharma';
    const generalCategory = colB || null; // map genericName

    // Map to minimal columns in products table
    const payload = {
      name,
      description,
      price: 0,
      stock: 0,
      low_stock: 10,
      category: 'Drugs',
      supplier,
      english_name: null,
      general_category: generalCategory,
      image_url: null,
    };

    try {
      await pool.query(
        `INSERT INTO products (name, description, price, stock, low_stock, category, supplier, english_name, general_category, image_url)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (name) DO UPDATE SET description=EXCLUDED.description, price=EXCLUDED.price, stock=EXCLUDED.stock, low_stock=EXCLUDED.low_stock, category=EXCLUDED.category, supplier=EXCLUDED.supplier, english_name=EXCLUDED.english_name, general_category=EXCLUDED.general_category, image_url=EXCLUDED.image_url`,
        [
          payload.name,
          payload.description,
          payload.price,
          payload.stock,
          payload.low_stock,
          payload.category,
          payload.supplier,
          payload.english_name,
          payload.general_category,
          payload.image_url,
        ]
      );
      inserted++;
    } catch (e) {
      console.warn('[import] Failed to upsert product:', { row: i + 1, name }, e.message);
    }
    if (inserted % 500 === 0) {
      console.log(`[import] Progress: ${inserted} rows inserted/upserted`);
    }
  }
  console.log(`[import] Completed. Total inserted/upserted: ${inserted}`);
}

async function main() {
  try {
    await dropAllTables();
    await initSchema();
    await importExcelToProducts();
  } catch (err) {
    console.error('[reset/import] Error:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();

