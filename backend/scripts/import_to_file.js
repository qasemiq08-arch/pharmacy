require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');

const logStream = fs.createWriteStream(path.join(__dirname, 'import_log.txt'), { flags: 'w' });
const log = (message) => {
  console.log(message);
  logStream.write(`${new Date().toISOString()} - ${message}\n`);
};

async function importIranPharmaDrugs() {
  log('🚀 Starting Iran Pharma drug import process...');
  
  const { sequelize } = require('../config/db');
  const Product = require('../models/Product');

  try {
    await sequelize.authenticate();
    log('✅ Database connected successfully.');

    log('📖 Reading Excel file...');
    const workbook = xlsx.readFile(path.join(__dirname, 'Iran_pharma.xlsx'));
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

    log(`📊 Found ${data.length - 1} drug entries in Excel file`);

    let importedCount = 0;
    let skippedCount = 0;
    let duplicateCount = 0;
    const errors = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      if (!row || row.every(cell => !cell)) {
        skippedCount++;
        continue;
      }
      
      try {
        const genericCode = row[0] ? row[0].toString().trim() : null;
        const genericName = row[1] ? row[1].toString().trim() : '';
        const brandName = row[2] ? row[2].toString().trim() : '';
        const manufacturer = row[3] ? row[3].toString().trim() : '';
        
        if (!genericName) {
          skippedCount++;
          continue;
        }
        
        let sellingPrice = Math.floor(Math.random() * (200000 - 5000) + 5000);
        const nameLower = genericName.toLowerCase();
        if (nameLower.includes('injection') || nameLower.includes('ampoule')) {
          sellingPrice = Math.floor(Math.random() * (500000 - 50000) + 50000);
        } else if (nameLower.includes('vitamin') || nameLower.includes('supplement')) {
          sellingPrice = Math.floor(Math.random() * (100000 - 10000) + 10000);
        }
        
        const purchasePrice = Math.floor(sellingPrice * 0.7);
        const stock = Math.floor(Math.random() * 200) + 10;
        const description = `داروی ${genericName}${brandName ? ' - برند: ' + brandName : ''}${manufacturer ? ' - تولیدکننده: ' + manufacturer : ''}`;
        
        let category = 'سایر';
        const genericNameLower = genericName.toLowerCase();
        
        if (genericNameLower.includes('antibiotic') || genericNameLower.includes('آنتی‌بیوتیک') || genericNameLower.includes('antibacterial')) {
          category = 'آنتی‌بیوتیک';
        } else if (genericNameLower.includes('vitamin') || genericNameLower.includes('ویتامین') || genericNameLower.includes('multivitamin')) {
          category = 'ویتامین و مکمل';
        } else if (genericNameLower.includes('pain') || genericNameLower.includes('مسکن') || genericNameLower.includes('analgesic')) {
          category = 'مسکن';
        } else if (genericNameLower.includes('heart') || genericNameLower.includes('قلب') || genericNameLower.includes('cardiac')) {
          category = 'قلب و عروق';
        }
        
        let dosage = null;
        let form = null;
        let packaging = null;
        
        const dosageMatch = genericName.match(/(\d+(?:\.\d+)?\s*(?:mg|g|ml|mcg|IU|%))/gi);
        if (dosageMatch) {
          dosage = dosageMatch.join(', ');
        }
        
        if (genericNameLower.includes('tablet')) form = 'قرص';
        else if (genericNameLower.includes('capsule')) form = 'کپسول';
        else if (genericNameLower.includes('syrup')) form = 'شربت';
        else if (genericNameLower.includes('injection')) form = 'آمپول';
        else if (genericNameLower.includes('solution')) form = 'محلول';
        else if (genericNameLower.includes('ointment')) form = 'پماد';
        else if (genericNameLower.includes('cream')) form = 'کرم';
        else if (genericNameLower.includes('drops')) form = 'قطره';
        else if (genericNameLower.includes('spray')) form = 'اسپری';
        
        const existingProduct = await Product.findOne({
          where: {
            [sequelize.Sequelize.Op.or]: [
              { genericCode: genericCode },
              { genericName: genericName }
            ]
          }
        });
        
        if (existingProduct) {
          duplicateCount++;
          if (duplicateCount <= 5) {
            log(`⚠️  Duplicate found: ${genericName} (skipping)`);
          }
          continue;
        }
        
        await Product.create({
          name: genericName,
          englishName: genericName,
          brandName: brandName || null,
          genericName: genericName,
          genericCode: genericCode,
          manufacturer: manufacturer || null,
          description: description,
          purchasePrice: purchasePrice,
          sellingPrice: sellingPrice,
          stock: stock,
          lowStock: 10,
          category: category,
          supplier: manufacturer || 'ایران فارما',
          dosage: dosage,
          form: form,
          packaging: packaging,
          isDrug: true
        });
        
        importedCount++;
        
        if (importedCount % 1000 === 0) {
          log(`✅ Imported ${importedCount} drugs...`);
        }
        
      } catch (error) {
        errors.push(`Row ${i + 1}: ${error.message}`);
        skippedCount++;
      }
    }

    log('\n🎉 === IMPORT SUMMARY ===');
    log(`📋 Total rows processed: ${data.length - 1}`);
    log(`✅ Successfully imported: ${importedCount}`);
    log(`⏭️  Skipped rows: ${skippedCount}`);
    log(`🔄 Duplicate products: ${duplicateCount}`);
    log(`❌ Errors encountered: ${errors.length}`);

    if (errors.length > 0) {
      log('\n📋 First 5 errors:');
      errors.slice(0, 5).forEach(error => log(`  - ${error}`));
      if (errors.length > 5) {
        log(`  ... and ${errors.length - 5} more errors`);
      }
    }

    log('\n✨ Drug import completed successfully!');
    
  } catch (error) {
    log(`❌ Error during import: ${error.stack}`);
  } finally {
    await sequelize.close();
    logStream.end();
  }
}

importIranPharmaDrugs();