const xlsx = require('xlsx');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to the database
const dbPath = path.join(__dirname, '../database/pharmacy.db');
const db = new sqlite3.Database(dbPath);

// Read the Excel file
const workbook = xlsx.readFile('Iran_pharma.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

console.log(`Processing ${data.length - 1} drug entries...`);

// Prepare the insert statement
const insertStmt = db.prepare(`
  INSERT INTO drugs (generic_code, generic_name, brand_name, manufacturer, price, stock, description, category)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

let importedCount = 0;
let skippedCount = 0;
let errors = [];

// Process each row (skip header row)
for (let i = 1; i < data.length; i++) {
  const row = data[i];
  
  if (!row || row.every(cell => !cell)) {
    skippedCount++;
    continue;
  }
  
  try {
    const genericCode = row[0];
    const genericName = row[1] ? row[1].toString().trim() : '';
    const brandName = row[2] ? row[2].toString().trim() : '';
    const manufacturer = row[3] ? row[3].toString().trim() : '';
    
    // Skip if essential data is missing
    if (!genericCode || !genericName) {
      skippedCount++;
      continue;
    }
    
    // Generate random price between 10,000 and 5,000,000 Rials
    const price = Math.floor(Math.random() * (5000000 - 10000) + 10000);
    
    // Generate random stock between 0 and 1000
    const stock = Math.floor(Math.random() * 1000);
    
    // Create description from available information
    const description = `داروی ${genericName} - ${brandName ? 'برند: ' + brandName + ' - ' : ''}تولیدکننده: ${manufacturer || 'نامشخص'}`;
    
    // Categorize drug based on generic name (simple categorization)
    let category = 'سایر';
    const genericNameLower = genericName.toLowerCase();
    
    if (genericNameLower.includes('antibiotic') || genericNameLower.includes('آنتی‌بیوتیک')) {
      category = 'آنتی‌بیوتیک';
    } else if (genericNameLower.includes('vitamin') || genericNameLower.includes('ویتامین')) {
      category = 'ویتامین';
    } else if (genericNameLower.includes('pain') || genericNameLower.includes('مسکن')) {
      category = 'مسکن';
    } else if (genericNameLower.includes('heart') || genericNameLower.includes('قلب')) {
      category = 'قلب و عروق';
    } else if (genericNameLower.includes('diabetes') || genericNameLower.includes('دیابت')) {
      category = 'دیابت';
    } else if (genericNameLower.includes('blood') || genericNameLower.includes('فشار خون')) {
      category = 'فشار خون';
    }
    
    insertStmt.run(genericCode, genericName, brandName, manufacturer, price, stock, description, category);
    importedCount++;
    
    // Log progress every 1000 records
    if (importedCount % 1000 === 0) {
      console.log(`Imported ${importedCount} drugs...`);
    }
    
  } catch (error) {
    errors.push(`Row ${i + 1}: ${error.message}`);
    skippedCount++;
  }
}

// Finalize the statement
insertStmt.finalize();

// Close the database
db.close();

console.log('\n=== IMPORT SUMMARY ===');
console.log(`Total rows processed: ${data.length - 1}`);
console.log(`Successfully imported: ${importedCount}`);
console.log(`Skipped rows: ${skippedCount}`);
console.log(`Errors encountered: ${errors.length}`);

if (errors.length > 0) {
  console.log('\nFirst 10 errors:');
  errors.slice(0, 10).forEach(error => console.log(`  - ${error}`));
  if (errors.length > 10) {
    console.log(`  ... and ${errors.length - 10} more errors`);
  }
}

console.log('\nDrug import completed successfully!');