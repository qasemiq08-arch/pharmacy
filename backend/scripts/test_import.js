console.log('Starting import test...');

try {
  require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });
  console.log('Environment loaded');
  
  const xlsx = require('xlsx');
  console.log('xlsx module loaded');
  
  // Read Excel file
  const workbook = xlsx.readFile('./Iran_pharma.xlsx');
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
  
  console.log(`Excel file read successfully: ${data.length - 1} rows`);
  console.log('First drug:', data[1]);
  
} catch (error) {
  console.error('Error:', error.message);
}