
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const fs = require('fs');
const Product = require('../models/Product');

dotenv.config({ path: path.join(__dirname, '..', 'config', 'config.env') });

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacy';
  await mongoose.connect(uri, {});
  console.log('MongoDB connected');
}

async function importGenericDrugs() {
  await connectDB();

  try {
    const drugsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'drugs.json'), 'utf-8'));
    let createdCount = 0;
    let updatedCount = 0;

    console.log(`Importing ${drugsData.length} generic drugs...`);

    for (const drug of drugsData) {
      const payload = {
        name: drug.name,
        englishName: drug.englishName,
        genericName: drug.genericName,
        ircCode: drug.ircCode,
        dosage: drug.dosage,
        form: drug.form,
        packaging: drug.packaging,
        manufacturer: drug.manufacturer,
        description: drug.description || drug.name,
        purchasePrice: drug.purchasePrice || 0,
        sellingPrice: drug.sellingPrice || 0,
        price: drug.sellingPrice || 0, // for backward compatibility
        stock: drug.stock || 100, // Default stock
        lowStock: drug.lowStock || 10,
        category: drug.category || 'نامشخص',
        supplier: drug.supplier || 'نامشخص',
      };

      const result = await Product.updateOne(
        { ircCode: drug.ircCode },
        { $set: payload },
        { upsert: true }
      );

      if (result.upsertedCount > 0) {
        createdCount++;
      } else if (result.modifiedCount > 0) {
        updatedCount++;
      }
    }

    console.log('--- Import Finished ---');
    console.log(`Total Created: ${createdCount}`);
    console.log(`Total Updated: ${updatedCount}`);

  } catch (error) {
    console.error('Error during generic drug import:', error);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
}

importGenericDrugs();
