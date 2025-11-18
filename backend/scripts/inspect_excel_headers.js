
const xlsx = require('xlsx');

const EXCEL_FILE_PATH = 'C:\\Users\\salam\\Documents\\trae_projects\\pharmacy\\backend\\scripts\\Iran_pharma_farsi.xlsx';

const workbook = xlsx.readFile(EXCEL_FILE_PATH);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const headers = xlsx.utils.sheet_to_json(worksheet, { header: 1 })[0];

console.log('Excel headers:', headers);
