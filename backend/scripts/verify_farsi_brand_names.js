const dotenv = require('dotenv');
dotenv.config({ path: './backend/config/config.env', override: true });

const xlsx = require('xlsx');
const { IranDrug } = require('../models');

const EXCEL_FILE_PATH = 'C:\\Users\\salam\\Documents\\trae_projects\\pharmacy\\backend\\scripts\\Iran_pharma_farsi.xlsx';

async function main() {
  try {
    const workbook = xlsx.readFile(EXCEL_FILE_PATH);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const excelData = xlsx.utils.sheet_to_json(worksheet);
    console.log(`Excel rows: ${excelData.length}`);

    const drugs = await IranDrug.findAll();
    console.log(`DB rows: ${drugs.length}`);

    let mismatchCount = 0;
    const samples = [];

    for (const drug of drugs) {
      const dbGenericCode = drug.genericCode ? String(drug.genericCode).trim() : '';
      const dbSupplier = drug.supplier ? String(drug.supplier).trim() : '';
      const dbBrandNameFa = drug.brandNameFa ? String(drug.brandNameFa).trim() : '';

      const match = excelData.find(row => {
        const excelGenericCode = row['کد ژنریک'] ? String(row['کد ژنریک']).trim() : '';
        const excelSupplier = row[' نام شرکت تامین کننده'] ? String(row[' نام شرکت تامین کننده']).trim() : '';
        return excelGenericCode === dbGenericCode && excelSupplier === dbSupplier;
      });

      if (match) {
        const excelBrandNameFa = match[' نام تجاری'] ? String(match[' نام تجاری']).trim() : '';
        if (excelBrandNameFa !== dbBrandNameFa) {
          mismatchCount++;
          if (samples.length < 10) {
            samples.push({
              id: drug.id,
              genericCode: dbGenericCode,
              supplier: dbSupplier,
              dbBrandNameFa,
              excelBrandNameFa,
            });
          }
        }
      }
    }

    console.log(`Mismatches remaining: ${mismatchCount}`);
    if (samples.length) {
      console.log('Sample mismatches:');
      for (const s of samples) {
        console.log(`${s.id} | ${s.genericCode} | ${s.supplier} | DB: '${s.dbBrandNameFa}' -> Excel: '${s.excelBrandNameFa}'`);
      }
    }

    console.log('Verification finished.');
  } catch (err) {
    console.error('Verification error:', err);
  }
}

main();
