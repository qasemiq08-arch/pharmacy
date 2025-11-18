
/*
  Import all drugs with full details from Daroyab into Products collection.
  - This scraper uses Playwright to handle dynamic, JS-rendered content.
  - It navigates from groups to individual drug pages.
  - It uses darooyabId for more reliable upserts.
*/

const path = require('path');
const dotenv = require('dotenv');
const { chromium } = require('playwright');
const mongoose = require('mongoose');
const Product = require('../models/Product');

dotenv.config({ path: path.join(__dirname, '..', 'config', 'config.env') });

const BASE_URL = 'https://www.darooyab.ir';

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacy';
  await mongoose.connect(uri, {});
  console.log('MongoDB connected');
}

async function extractField(page, fieldName) {
    const locator = page.locator(`#${fieldName} + .drug-items-text`);
    if (await locator.count() > 0) {
        return await locator.innerText();
    }
    return null;
}

async function getTextOrNull(page, selector) {
  const locator = page.locator(selector);
  const count = await locator.count();
  if (count > 0) {
    return await locator.first().innerText();
  }
  return null;
}

async function getAllTextsOrEmpty(page, selector) {
  const locator = page.locator(selector);
  const count = await locator.count();
  if (count > 0) {
    return await locator.allInnerTexts();
  }
  return [];
}

async function getAttributeOrNull(page, selector, attr) {
  const locator = page.locator(selector);
  const count = await locator.count();
  if (count > 0) {
    return await locator.first().getAttribute(attr);
  }
  return null;
}

async function scrapeDrugDetails(page, drugUrl) {
  try {
    await page.goto(drugUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

    const darooyabId = new URL(drugUrl, BASE_URL).pathname;

    const schema = {
      name: await getTextOrNull(page, 'h1, h1.drug-title, .GenericTitle, .titleGeneric'),
      englishName: await getTextOrNull(page, '.drug-title-en, .EnglishNumericFont'),
      brandName: await getTextOrNull(page, '.drug-brand-name, .BrandName'),
      manufacturer: await getTextOrNull(page, '.drug-manufacturer a, .Manufacturer a, .drug-manufacturer, .Manufacturer'),
      darooyabId,
      introduction: await extractField(page, 'introduction'),
      mechanism: await extractField(page, 'mechanism'),
      pharmacokinetics: {
        absorption: await extractField(page, 'absorption'),
        distribution: await extractField(page, 'distribution'),
        metabolism: await extractField(page, 'metabolism'),
        eliminationHalfLife: await extractField(page, 'elimination-half-life'),
        proteinBinding: await extractField(page, 'protein-binding'),
      },
      indications: await extractField(page, 'indications'),
      sideEffects: await extractField(page, 'side-effects'),
      drugInteractions: await extractField(page, 'drug-interactions'),
      dosageForms: await getAllTextsOrEmpty(page, '.drug-dosage-form, .DosageForms li, .dosageForm li'),
      imageUrl: await getAttributeOrNull(page, '.drug-image img, .GenericImage img', 'src'),
    };

    // Clean up empty fields
    Object.keys(schema).forEach(key => {
      if (!schema[key] || (typeof schema[key] === 'object' && Object.keys(schema[key]).length === 0)) {
        delete schema[key];
      }
    });
    if(schema.pharmacokinetics && !Object.values(schema.pharmacokinetics).some(v => v)) {
      delete schema.pharmacokinetics;
    }

    return schema;
  } catch (error) {
    console.warn(`Failed to scrape details from ${drugUrl}: ${error.message}`);
    return null;
  }
}

async function getDrugUrlsFromGroup(page, groupUrl) {
  try {
    await page.goto(groupUrl, { waitUntil: 'networkidle', timeout: 30000 });
    const drugUrls = await page.evaluate((base) => {
        const links = new Set();
        // Daroyab uses pattern like /G-56/Diclofenac with class ahref_Generic
        document.querySelectorAll('a.ahref_Generic[href^="/G-"]').forEach(a => {
          const href = a.getAttribute('href');
          if (href) links.add(new URL(href, base).href);
        });
        return Array.from(links);
    }, BASE_URL);
    return drugUrls;
  } catch (error) {
    console.warn(`Failed to get drug URLs from ${groupUrl}: ${error.message}`);
    return [];
  }
}

async function getGroupUrls(page) {
  try {
    await page.goto(`${BASE_URL}/DrugGroups`, { waitUntil: 'networkidle', timeout: 30000 });
    const groupUrls = await page.evaluate((base) => {
        const links = new Set();
        document.querySelectorAll('a[href*="/DrugGroups/"]').forEach(a => links.add(new URL(a.href, base).href));
        return Array.from(links);
    }, BASE_URL);
    return groupUrls;
  } catch (error) {
    console.error(`Failed to get group URLs: ${error.message}`);
    return [];
  }
}

async function upsertDrug(drugData, category) {
  if (!drugData || !drugData.name) {
    return { status: 'skipped' };
  }

  const payload = {
    ...drugData,
    category: category || 'نامشخص',
    description: drugData.introduction || `Imported from Daroyab - ${category}`,
    price: 0,
    stock: 0,
    lowStock: 10,
    supplier: drugData.manufacturer || 'نامشخص',
  };

  try {
    const existing = await Product.findOne({ darooyabId: drugData.darooyabId }).select('_id');
    await Product.updateOne(
      { darooyabId: drugData.darooyabId },
      { $set: payload },
      { upsert: true }
    );
    return { status: existing ? 'updated' : 'created' };
  } catch (error) {
    console.error(`Failed to upsert ${drugData.name}:`, error.message);
    return { status: 'failed' };
  }
}

async function debugGroupPage() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const groupId = process.env.DY_DEBUG_GROUP_ID || '1';
  const groupUrl = `${BASE_URL}/DrugGroups/${groupId}`; // Example group

  try {
    const fs = require('fs');
    await page.goto(groupUrl, { waitUntil: 'networkidle', timeout: 60000 });
    // Wait for at least one anchor to appear
    try { await page.waitForSelector('a', { timeout: 10000 }); } catch {}

    const content = await page.content();
    fs.writeFileSync(`darooyab_group_${groupId}_debug.html`, content);

    const anchors = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a')).map(a => ({
        href: a.getAttribute('href'),
        text: (a.textContent || '').trim(),
        class: a.className || '',
        id: a.id || '',
        role: a.getAttribute('role') || '',
        dataId: a.getAttribute('data-id') || '',
        onclick: a.getAttribute('onclick') || ''
      }));
    });

    fs.writeFileSync(`darooyab_group_${groupId}_links.json`, JSON.stringify({
      url: groupUrl,
      totalAnchors: anchors.length,
      anchors,
      drugsLike: anchors.filter(a => (a.href || '').includes('/Drugs')),
    }, null, 2));

    console.log(`Saved HTML to darooyab_group_${groupId}_debug.html and anchors to darooyab_group_${groupId}_links.json`);
  } catch (error) {
    console.error(`Failed to debug group page: ${error.message}`);
  } finally {
    await browser.close();
  }
}

async function importAll() {
  await connectDB();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  const groupUrls = await getGroupUrls(page);
  let totalCreated = 0, totalUpdated = 0, totalFailed = 0;

  console.log(`Found ${groupUrls.length} drug groups. Starting import...`);

  for (const groupUrl of groupUrls) {
    const groupName = groupUrl.split('/').filter(Boolean).pop();
    console.log(`
--- Scraping Group: ${groupName} ---`);
    const drugUrls = await getDrugUrlsFromGroup(page, groupUrl);
    console.log(`Found ${drugUrls.length} drugs in this group.`);

    let groupCreated = 0, groupUpdated = 0, groupFailed = 0;

    for (const drugUrl of drugUrls) {
      const drugData = await scrapeDrugDetails(page, drugUrl);
      if (drugData) {
        const result = await upsertDrug(drugData, groupName);
        if (result.status === 'created') groupCreated++;
        if (result.status === 'updated') groupUpdated++;
        if (result.status === 'failed') groupFailed++;
      } else {
        groupFailed++;
      }
    }
    
    console.log(`Group ${groupName} summary: ${groupCreated} created, ${groupUpdated} updated, ${groupFailed} failed.`);
    totalCreated += groupCreated;
    totalUpdated += groupUpdated;
    totalFailed += groupFailed;
  }

  console.log(`
--- Import Finished ---`);
  console.log(`Total Created: ${totalCreated}`);
  console.log(`Total Updated: ${totalUpdated}`);
  console.log(`Total Failed: ${totalFailed}`);

  await browser.close();
  await mongoose.disconnect();
}

async function run() {
    await importAll();
}

run().catch(async (e) => {
  console.error('A critical error occurred:', e);
  try { 
    await mongoose.disconnect(); 
  } catch {}
  process.exit(1);
});
