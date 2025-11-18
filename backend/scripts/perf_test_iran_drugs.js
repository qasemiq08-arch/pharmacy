const http = require('http');

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

function get(path) {
  return new Promise((resolve, reject) => {
    const start = process.hrtime.bigint();
    const req = http.get(`${API_BASE}${path}`, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        const end = process.hrtime.bigint();
        const ms = Number(end - start) / 1e6;
        resolve({ status: res.statusCode, ms, len: data.length });
      });
    });
    req.on('error', (err) => reject(err));
  });
}

async function run() {
  const cases = [
    '/api/v1/iran-drugs?limit=50&page=1',
    '/api/v1/iran-drugs?q=aspirin&limit=50&page=1',
    '/api/v1/iran-drugs?q=آسپیرین&fields=genericNameFa,brandNameFa&limit=50&page=1',
    '/api/v1/iran-drugs?q=syrup&fields=dosageForm&limit=50&page=1',
    '/api/v1/iran-drugs?q=tablet oral&fields=dosageForm,administrationRoute&limit=50&page=1',
    '/api/v1/iran-drugs?supplier=داروپخش&limit=50&page=1',
    '/api/v1/iran-drugs?genericCode=123&limit=50&page=1',
    '/api/v1/iran-drugs?idFrom=100&idTo=500&limit=50&page=1',
  ];
  console.log('Running IranDrugs performance tests...');
  for (const path of cases) {
    try {
      const res = await get(path);
      console.log(`${path} -> ${res.status} | ${res.ms.toFixed(1)} ms | ${res.len} bytes`);
    } catch (err) {
      console.error(`${path} -> ERROR`, err.message);
    }
  }
}

run().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });

