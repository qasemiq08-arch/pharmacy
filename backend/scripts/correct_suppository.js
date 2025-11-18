
require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');

async function correctSuppositoryClassification() {
  console.log('Correcting suppository classification...');
  const [count] = await IranDrug.update(
    { administrationRoute: 'Rectal' },
    {
      where: {
        administrationRoute: 'Oral',
        [Op.or]: [
          { genericName: { [Op.iLike]: '%suppository%' } },
          { brandName: { [Op.iLike]: '%suppository%' } },
          { genericNameFa: { [Op.iLike]: '%شیاف%' } },
          { brandNameFa: { [Op.iLike]: '%شیاف%' } },
        ],
      },
    }
  );

  console.log(`Updated ${count} records.`);
  console.log('Correction complete.');
}

correctSuppositoryClassification().catch(err => {
  console.error('Correction script error:', err);
  process.exit(1);
});
