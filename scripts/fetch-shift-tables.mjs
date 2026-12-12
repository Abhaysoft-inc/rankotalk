// Builds src/data/marks-percentile-shifts-2026.json: the model's percentile and rank for every shift,
// at every 5 marks from 0 to 300. Run by hand after the model changes:  node scripts/fetch-shift-tables.mjs
// Then run  node scripts/write-shift-tables.mjs  to refresh the tables in the marks vs percentile guide.
// The site build never calls the API, so a sleeping Space cannot break a deploy.
import { writeFile } from 'node:fs/promises';

const BASE = 'https://abhaytrains-jee-rank-predictor-blend.hf.space';
const STEP = 5;
const CONCURRENCY = 6;
const OUT = new URL('../src/data/marks-percentile-shifts-2026.json', import.meta.url);

async function call(path, init) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`${BASE}${path}`, { ...init, signal: AbortSignal.timeout(120_000) });
      if (res.ok) return res.json();
      if (res.status < 500) throw new Error(`${res.status} ${await res.text()}`);
    } catch (e) {
      if (attempt === 3) throw e;
    }
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
}

const shifts = (await call('/shifts', { method: 'GET' })).valid_shifts;
const marksList = Array.from({ length: 300 / STEP + 1 }, (_, i) => i * STEP);
const jobs = shifts.flatMap((shift) => marksList.map((marks) => ({ shift, marks })));
const results = new Map(shifts.map((s) => [s, []]));

let next = 0;
let done = 0;
async function worker() {
  while (next < jobs.length) {
    const { shift, marks } = jobs[next++];
    const r = await call('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marks, shift }),
    });
    if (typeof r.percentile !== 'number' || typeof r.rank !== 'number' || r.shift !== shift) {
      throw new Error(`Unexpected response for ${shift} ${marks}: ${JSON.stringify(r)}`);
    }
    results.get(shift).push({ marks, percentile: r.percentile, rank: r.rank });
    if (++done % 100 === 0) console.log(`${done}/${jobs.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const data = {
  fetched: new Date().toISOString().slice(0, 10),
  source: `${BASE}/predict (one shift at a time)`,
  step: STEP,
  candidates: 1538468,
  shifts: shifts.map((id) => ({ id, rows: results.get(id).sort((a, b) => a.marks - b.marks) })),
};
await writeFile(OUT, JSON.stringify(data) + '\n');
console.log(`Wrote ${shifts.length} shifts x ${marksList.length} marks to ${OUT.pathname}`);
