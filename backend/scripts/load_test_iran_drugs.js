// Simple load test to measure latency and concurrency for IranDrugs search
// Runs mixed queries under configurable concurrency and reports p50/p95/p99
const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
const endpoint = '/api/v1/iran-drugs';

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function singleCall(params) {
  const url = new URL(endpoint, baseUrl);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  const t0 = performance.now();
  const res = await fetch(url);
  const t1 = performance.now();
  const ms = t1 - t0;
  if (!res.ok) {
    return { ok: false, ms, status: res.status };
  }
  // read small body to ensure transfer complete
  await res.json().catch(() => ({}));
  return { ok: true, ms };
}

async function run() {
  const concurrency = Number(process.env.CONCURRENCY || 1000);
  const rounds = Number(process.env.ROUNDS || 1);
  const useMV = (process.env.USE_MV || 'false').toLowerCase();
  const paramsPool = [
    { q: 'acetaminophen', limit: 20 },
    { q: 'ایبوپروفن', limit: 20 },
    { supplier: 'Darou Pakhsh', limit: 20 },
    { dosageForm: 'tablet', limit: 20 },
    { administrationRoute: 'oral', limit: 20 },
    { genericCode: 'A01', limit: 20 },
    { idFrom: 100, idTo: 500, limit: 20 },
    { q: 'کپسول خوراکی', limit: 20 },
  ].map((p) => (useMV === 'true' ? { ...p, useMV: '1' } : p));

  const latencies = [];
  let okCount = 0;
  let failCount = 0;

  for (let r = 0; r < rounds; r++) {
    const tasks = [];
    for (let i = 0; i < concurrency; i++) {
      const params = paramsPool[i % paramsPool.length];
      tasks.push(singleCall(params));
    }
    const results = await Promise.allSettled(tasks);
    for (const r of results) {
      if (r.status === 'fulfilled') {
        const { ok, ms } = r.value;
        latencies.push(ms);
        ok ? okCount++ : failCount++;
      } else {
        failCount++;
      }
    }
  }

  const p50 = percentile(latencies, 50);
  const p95 = percentile(latencies, 95);
  const p99 = percentile(latencies, 99);
  const avg = latencies.reduce((a, b) => a + b, 0) / (latencies.length || 1);
  console.log(`Calls: ${latencies.length}, OK: ${okCount}, Fail: ${failCount}`);
  console.log(`Avg: ${Math.round(avg)}ms, p50: ${Math.round(p50)}ms, p95: ${Math.round(p95)}ms, p99: ${Math.round(p99)}ms`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

