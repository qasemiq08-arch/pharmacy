
require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const { IranDrug } = require('../models');

const verifyData = async () => {
  try {
    const count = await IranDrug.count({
      where: {
        brandNameFa: {
          [require('sequelize').Op.ne]: null
        }
      }
    });
    console.log(`Found ${count} records with non-null brandNameFa.`);
  } catch (error) {
    console.error('Error verifying data:', error);
  } finally {
    process.exit();
  }
};

verifyData();
