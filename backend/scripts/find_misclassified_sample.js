
require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');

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
    limit: 10,
  });

  if (misclassified.length > 0) {
    console.log(`Found ${misclassified.length} misclassified records:`);
    console.log(misclassified.map(d => ({
      id: d.id,
      genericName: d.genericName,
      route: d.administrationRoute,
    })));
  } else {
    console.log('No misclassified records found.');
  }

  console.log('Verification complete.');
}

findMisclassifiedRecords().catch(err => {
  console.error('Verification script error:', err);
  process.exit(1);
});
