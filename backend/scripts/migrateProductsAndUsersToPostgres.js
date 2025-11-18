const path = require('path');
const dotenv = require('dotenv');
// Load env BEFORE importing pg to ensure correct cfg
dotenv.config({ path: path.join(__dirname, '..', 'config', 'config.env'), override: true });

const mongoose = require('mongoose');
const fs = require('fs');
const { pool, initSchema } = require('../config/pg');
const Product = require('../models/Product');
const User = require('../models/User');

async function connectMongo() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacy';
  await mongoose.connect(uri, {});
  console.log('MongoDB connected');
}

function loadJsonIfExists(relPath) {
  try {
    const abs = path.join(__dirname, '..', relPath);
    if (!fs.existsSync(abs)) return null;
    const raw = fs.readFileSync(abs, 'utf8');
    const data = JSON.parse(raw);
    if (Array.isArray(data)) return data;
    return null;
  } catch (e) {
    console.warn(`Failed to load JSON from ${relPath}:`, e.message);
    return null;
  }
}

async function migrateProducts(mongoAvailable = true) {
  let migrated = 0;
  let total = 0;
  let sourceIter;

  if (mongoAvailable) {
    total = await Product.countDocuments();
    console.log(`Found ${total} products in MongoDB`);
    sourceIter = Product.find().cursor();
  } else {
    const jsonData = loadJsonIfExists('data/products.json');
    if (!jsonData) {
      throw new Error('No MongoDB and no data/products.json found for products migration');
    }
    total = jsonData.length;
    console.log(`Using products from data/products.json: ${total} records`);
    // Create an async iterator over JSON
    sourceIter = (async function* () { for (const p of jsonData) yield p; })();
  }

  for await (const p of sourceIter) {
    const name = p.name && String(p.name).trim();
    const description = p.description || '';
    const price = Number(p.sellingPrice != null ? p.sellingPrice : p.price != null ? p.price : 0);
    const stock = Number(p.stock || 0);
    const lowStock = Number(p.lowStock ?? 10);
    const category = p.category || 'Uncategorized';
    const supplier = p.supplier || 'Unknown';
    const englishName = p.englishName || null;
    const generalCategory = p.genericName || p.generalCategory || null;
    const imageUrl = p.imageUrl || null;

    if (!name || !description || !Number.isFinite(price) || !Number.isInteger(stock) || !category || !supplier) {
      console.warn('Skipping product due to missing required fields:', { id: p._id, name });
      continue;
    }

    await pool.query(
      `INSERT INTO products (name, description, price, stock, low_stock, category, supplier, english_name, general_category, image_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (name)
       DO UPDATE SET description=EXCLUDED.description, price=EXCLUDED.price, stock=EXCLUDED.stock, low_stock=EXCLUDED.low_stock, category=EXCLUDED.category, supplier=EXCLUDED.supplier, english_name=EXCLUDED.english_name, general_category=EXCLUDED.general_category, image_url=EXCLUDED.image_url`,
      [name, description, price, stock, lowStock, category, supplier, englishName, generalCategory, imageUrl]
    );
    migrated += 1;
    if (migrated % 100 === 0) console.log(`Migrated ${migrated}/${total} products...`);
  }
  console.log(`Products migration complete: ${migrated}/${total}`);
}

async function migrateUsers(mongoAvailable = true) {
  let migrated = 0;
  let total = 0;
  let users;

  if (mongoAvailable) {
    total = await User.countDocuments();
    console.log(`Found ${total} users in MongoDB`);
    users = await User.find().select('+password');
  } else {
    users = loadJsonIfExists('data/users.json');
    if (!users) {
      console.warn('No MongoDB and no data/users.json found. Skipping users migration.');
      return;
    }
    total = users.length;
    console.log(`Using users from data/users.json: ${total} records`);
  }

  for (const u of users) {
    const name = u.name && String(u.name).trim();
    const email = u.email && String(u.email).trim();
    const password = u.password; // expected hashed if from Mongo, raw or hashed in JSON
    const role = (u.role === 'admin' ? 'admin' : 'user');
    const createdAt = u.createdAt ? new Date(u.createdAt) : new Date();

    if (!name || !email || !password) {
      console.warn('Skipping user due to missing required fields:', { id: u._id, email });
      continue;
    }

    await pool.query(
      `INSERT INTO users (name, email, password, role, created_at)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (email)
       DO UPDATE SET name=EXCLUDED.name, password=EXCLUDED.password, role=EXCLUDED.role`,
      [name, email, password, role, createdAt]
    );
    migrated += 1;
  }
  console.log(`Users migration complete: ${migrated}/${total}`);
}

async function main() {
  let mongoAvailable = true;
  try {
    await initSchema(); // ensure tables exist
    try {
      await connectMongo();
    } catch (e) {
      mongoAvailable = false;
      console.warn('MongoDB connection failed, attempting JSON fallback:', e.message);
    }
    await migrateProducts(mongoAvailable);
    await migrateUsers(mongoAvailable);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  } finally {
    try { await mongoose.disconnect(); } catch {}
    await pool.end();
  }
}

main();
