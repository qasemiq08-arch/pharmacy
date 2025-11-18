
require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');
const fs = require('fs');

async function findMisclassifiedRecords() {
  console.log('Searching for misclassified records...');
  const misclassified = await IranDrug.findAll({
    where: {
      administrationRoute: 'Oral',
      [Op.or]: [
        { genericName: { [Op.iLike]: '%rectal%' } },
        { brandName: { [Op.iLike]: '%rectal%' } },
        { genericNameFa: { [Op.iLike]: '%رکتال%' } },
        { brandNameFa: { [Op.iLike]: '%رکتال%' } },
      ],
    },
    attributes: ['id', 'genericName', 'brandName', 'dosageForm', 'administrationRoute'],
  });

  if (misclassified.length > 0) {
    console.log(`Found ${misclassified.length} misclassified records.`);
    const data = JSON.stringify(misclassified, null, 2);
    fs.writeFileSync('misclassified_records.json', data);
    console.log('Misclassified records saved to misclassified_records.json');
  } else {
    console.log('No misclassified records found.');
  }

  console.log('Verification complete.');
}

findMisclassifiedRecords().catch(err => {
  console.error('Verification script error:', err);
  process.exit(1);
});
