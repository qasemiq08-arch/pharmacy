
const dotenv = require('dotenv');
dotenv.config({ path: './backend/config/config.env', override: true });

const xlsx = require('xlsx');
const { IranDrug } = require('../models');

const EXCEL_FILE_PATH = 'C:\\Users\\salam\\Documents\\trae_projects\\pharmacy\\backend\\scripts\\Iran_pharma_farsi.xlsx';

async function debug() {
  try {
    // --- 1. Inspect Excel Data ---
    const workbook = xlsx.readFile(EXCEL_FILE_PATH);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const excelData = xlsx.utils.sheet_to_json(worksheet);
    const exampleExcelRow = excelData[218]; // Row 219

    if (exampleExcelRow) {
      console.log('--- Excel Row Keys ---');
      console.log(Object.keys(exampleExcelRow));
      console.log('----------------------');
    }

  } catch (error) {
    console.error('Error during debugging:', error);
  }
}

debug();