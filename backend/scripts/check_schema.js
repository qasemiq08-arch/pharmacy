require('dotenv').config({ path: require('path').join(__dirname, '../config/config.env') });

const { sequelize } = require('../config/db');
const Product = require('../models/Product');

async function checkSchema() {
  try {
    await sequelize.authenticate();
    console.log('Connected to database');
    
    // Get table description
    const tableDescription = await sequelize.getQueryInterface().describeTable('Products');
    console.log('\nTable columns:');
    Object.keys(tableDescription).forEach(col => {
      console.log(`  ${col}: ${tableDescription[col].type}`);
    });
    
    // Check if table exists
    const tableExists = await sequelize.getQueryInterface().tableExists('Products');
    console.log(`\nTable exists: ${tableExists}`);
    
    // Count existing products
    const productCount = await Product.count();
    console.log(`Existing products: ${productCount}`);
    
    // Show first product as example
    if (productCount > 0) {
      const firstProduct = await Product.findOne();
      console.log('\nFirst product example:');
      console.log(`  Name: ${firstProduct.name}`);
      console.log(`  Generic Name: ${firstProduct.genericName}`);
      console.log(`  Brand: ${firstProduct.brandName}`);
      console.log(`  Manufacturer: ${firstProduct.manufacturer}`);
      console.log(`  Price: ${firstProduct.sellingPrice}`);
      console.log(`  Stock: ${firstProduct.stock}`);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await sequelize.close();
  }
}

checkSchema();