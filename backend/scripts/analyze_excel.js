const xlsx = require('xlsx');

// Read the Excel file
const workbook = xlsx.readFile('Iran_pharma.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

console.log('Sheet name:', sheetName);
console.log('Total rows:', data.length);
console.log('\nHeaders (first row):', data[0]);
console.log('\nFirst 10 rows of data:');
data.slice(1, 11).forEach((row, index) => {
  console.log(`Row ${index + 1}:`, row);
});

// Analyze data structure
console.log('\n=== DATA ANALYSIS ===');
console.log('Number of columns:', data[0].length);
console.log('Column names:');
data[0].forEach((header, index) => {
  console.log(`  ${index + 1}. ${header}`);
});

// Check for empty rows
const emptyRows = data.filter(row => row.every(cell => !cell)).length;
console.log(`\nEmpty rows: ${emptyRows}`);

// Sample some data
console.log('\n=== SAMPLE DATA (Rows 2-6) ===');
for (let i = 1; i < Math.min(6, data.length); i++) {
  console.log(`\nRow ${i + 1}:`);
  data[0].forEach((header, colIndex) => {
    console.log(`  ${header}: ${data[i][colIndex] || 'N/A'}`);
  });
}