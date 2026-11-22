// Builds src/data/marks-percentile-2026.json from the marks → percentile model API (no shift = median across shifts).
// Run by hand after the model changes: node scripts/fetch-marks-table.mjs
// The site build never calls the API for this table, so a sleeping Space cannot break a deploy.
import { writeFile } from 'node:fs/promises';

const BASE = 'https://abhaytrains-jee-rank-predictor-blend.hf.space';
const MARKS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250, 260, 270, 280, 290, 300];
const OUT = new URL('../src/data/marks-percentile-2026.json', import.meta.url);

async function post(path, body) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      });
      if (res.ok) return res.json();
      if (res.status < 500) throw new Error(`${res.status} ${await res.text()}`);
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
}

const rows = [];
for (const marks of MARKS) {
  const r = await post('/predict', { marks });
  if (typeof r.percentile !== 'number' || typeof r.low !== 'number' || typeof r.high !== 'number') {
    throw new Error(`Unexpected response for ${marks}: ${JSON.stringify(r)}`);
  }
  rows.push({ marks, percentile: r.percentile, low: r.low, high: r.high, rank: r.rank, rankBest: r.rank_best, rankWorst: r.rank_worst });
  console.log(marks, r.percentile, r.low, r.high, r.rank);
}

const shifts = (await (await fetch(`${BASE}/shifts`)).json()).valid_shifts;
const data = {
  fetched: new Date().toISOString().slice(0, 10),
  source: `${BASE}/predict (no shift: median and range across shifts)`,
  shifts: shifts.length,
  candidates: 1538468,
  rows,
};
await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
console.log(`Wrote ${rows.length} rows to ${OUT.pathname}`);
