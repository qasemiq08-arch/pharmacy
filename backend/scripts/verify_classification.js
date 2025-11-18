require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');

async function main() {
  try {
    const total = await IranDrug.count();
    const dfCount = await IranDrug.count({ where: { dosageForm: { [Op.ne]: null } } });
    const rtCount = await IranDrug.count({ where: { administrationRoute: { [Op.ne]: null } } });
    console.log(`Total: ${total}, dosageForm set: ${dfCount}, administrationRoute set: ${rtCount}`);
    const samples = await IranDrug.findAll({ where: { dosageForm: { [Op.ne]: null } }, limit: 3, attributes: ['id','genericName','brandName','dosageForm','administrationRoute'] });
    console.log('Samples:', samples.map(s => s.toJSON()));
  } catch (e) {
    console.error('Verify error:', e);
  } finally {
    process.exit(0);
  }
}

main();

