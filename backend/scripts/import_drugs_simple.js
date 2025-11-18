require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });

console.log('Starting drug import process...');
console.log('Environment variables loaded:');
console.log('- PG_HOST:', process.env.PG_HOST);
console.log('- PG_USER:', process.env.PG_USER);
console.log('- PG_DATABASE:', process.env.PG_DATABASE);

try {
  const xlsx = require('xlsx');
  const path = require('path');

  // Read the Excel file
  console.log('\nReading Excel file...');
  const workbook = xlsx.readFile(path.join(__dirname, 'Iran_pharma.xlsx'));
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

  console.log(`Found ${data.length - 1} drug entries in Excel file`);
  console.log('Headers:', data[0]);
  
  // Show first 5 entries
  console.log('\nFirst 5 drug entries:');
  for (let i = 1; i <= Math.min(5, data.length - 1); i++) {
    const row = data[i];
    console.log(`Row ${i}:`);
    console.log(`  Code: ${row[0]}`);
    console.log(`  Generic Name: ${row[1]}`);
    console.log(`  Brand Name: ${row[2] || 'N/A'}`);
    console.log(`  Manufacturer: ${row[3] || 'N/A'}`);
    console.log('');
  }

  // Try to connect to database
  console.log('Attempting to connect to database...');
  const { sequelize } = require('../config/db');
  
  sequelize.authenticate()
    .then(async () => {
      console.log('Database connected successfully!');
      
      // Import the Product model
      const Product = require('../models/Product');
      
      // Sync the model
      await sequelize.sync();
      console.log('Database synchronized');
      
      let importedCount = 0;
      let skippedCount = 0;
      
      // Process a small batch first (first 10 drugs)
      console.log('\nProcessing first 10 drugs as a test...');
      
      for (let i = 1; i <= Math.min(10, data.length - 1); i++) {
        const row = data[i];
        
        if (!row || !row[1]) {
          skippedCount++;
          continue;
        }
        
        try {
          const genericCode = row[0] ? row[0].toString().trim() : null;
          const genericName = row[1].toString().trim();
          const brandName = row[2] ? row[2].toString().trim() : '';
          const manufacturer = row[3] ? row[3].toString().trim() : '';
          
          // Generate random price and stock
          const sellingPrice = Math.floor(Math.random() * (500000 - 10000) + 10000);
          const purchasePrice = Math.floor(sellingPrice * 0.7);
          const stock = Math.floor(Math.random() * 100);
          
          // Create description
          const description = `داروی ${genericName}${brandName ? ' - برند: ' + brandName : ''}${manufacturer ? ' - تولیدکننده: ' + manufacturer : ''}`;
          
          // Create product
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
            category: 'سایر',
            supplier: manufacturer || 'ایران فارما',
            isDrug: true,
            isAvailableOnline: true,
            requiresPrescription: false,
            maxOrderQuantity: 10
          });
          
          importedCount++;
          console.log(`✓ Imported: ${genericName}`);
          
        } catch (error) {
          console.log(`✗ Error importing row ${i}: ${error.message}`);
          skippedCount++;
        }
      }
      
      console.log('\n=== TEST IMPORT SUMMARY ===');
      console.log(`Successfully imported: ${importedCount}`);
      console.log(`Skipped: ${skippedCount}`);
      
      if (importedCount > 0) {
        console.log('\nTest successful! You can now run the full import.');
        console.log('To import all drugs, modify the loop to process all rows.');
      }
      
      await sequelize.close();
      
    })
    .catch(error => {
      console.error('Database connection failed:', error);
      console.log('\nNote: Make sure PostgreSQL is running and environment variables are set correctly.');
    });
    
} catch (error) {
  console.error('Error during import process:', error);
}