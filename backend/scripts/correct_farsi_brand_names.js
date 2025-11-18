
const dotenv = require('dotenv');
dotenv.config({ path: './backend/config/config.env', override: true });

const xlsx = require('xlsx');
const { IranDrug } = require('../models');
const { Op } = require('sequelize');

const EXCEL_FILE_PATH = 'C:\\Users\\salam\\Documents\\trae_projects\\pharmacy\\backend\\scripts\\Iran_pharma_farsi.xlsx';

async function main() {
  try {
    // Read the Excel file
    const workbook = xlsx.readFile(EXCEL_FILE_PATH);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const excelData = xlsx.utils.sheet_to_json(worksheet);

    console.log(`Found ${excelData.length} records in the Excel file.`);

    const drugsToUpdate = await IranDrug.findAll();

    console.log(`Found ${drugsToUpdate.length} records in the database to check.`);

    let updatedCount = 0;

    for (const drug of drugsToUpdate) {
      const excelMatch = excelData.find(row => {
        const excelGenericCode = row['کد ژنریک'] ? String(row['کد ژنریک']).trim() : '';
        const dbGenericCode = drug.genericCode ? String(drug.genericCode).trim() : '';
        const excelSupplier = row[' نام شرکت تامین کننده'] ? String(row[' نام شرکت تامین کننده']).trim() : '';
        const dbSupplier = drug.supplier ? String(drug.supplier).trim() : '';
        return excelGenericCode === dbGenericCode && excelSupplier === dbSupplier;
      });

      if (excelMatch) {
        const correctBrandNameFa = excelMatch[' نام تجاری'] ? String(excelMatch[' نام تجاری']).trim() : '';
        const dbBrandNameFa = drug.brandNameFa ? String(drug.brandNameFa).trim() : '';

        if (dbBrandNameFa !== correctBrandNameFa) {
          drug.brandNameFa = correctBrandNameFa;
          await drug.save();
          updatedCount++;
        }
      }
    }

    console.log(`Updated ${updatedCount} records with the correct Farsi brand name.`);

    console.log('Farsi brand name correction process finished.');
  } catch (error) {
    console.error('Error during Farsi brand name correction:', error);
  } finally {
    // Close the database connection if needed
  }
}

main();