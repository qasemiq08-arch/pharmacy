require('dotenv').config({ path: 'C:\\Users\\salam\\Documents\\trae_projects\\pharmacy\\backend\\config\\config.env' });
const { Sale } = require('./models');

async function checkSaleTable() {
  try {
    console.log('Testing Sale model...');
    
    // Check table structure
    const tableInfo = await Sale.describe();
    console.log('Table structure:');
    console.log(JSON.stringify(tableInfo, null, 2));
    
    // Try to find one record
    const sale = await Sale.findOne();
    console.log('Sale model works');
    
  } catch (error) {
    console.error('Error:', error.message);
    console.error('Full error:', error);
  }
}

checkSaleTable();