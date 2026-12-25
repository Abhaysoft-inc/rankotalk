// Turns the raw JoSAA pages saved by scripts/fetch-josaa-orcr.py into src/data/josaa-closing-ranks-<year>.json.
//   node scripts/build-josaa-tables.mjs data      raw HTML → JSON (needs data/raw/josaa)
//   node scripts/build-josaa-tables.mjs guides    JSON → the tables in the closing-rank guides
//   node scripts/build-josaa-tables.mjs predictor JSON → src/data/predictor-cutoffs.json and predictor-iit-cutoffs.json (last round only, for the browser)
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { branchName, changes, kindOf, shortName, toSeat, unpack } from '../src/components/josaa/closingRanks.ts';
import { iitBranchName, iitShortName, toIitSeat } from '../src/components/josaa/iit.ts';
import * as T from '../src/components/josaa/tables.ts';
import { homeQuotas, stateOf } from '../src/components/predictor/institutes.ts';

const RAW = new URL('../data/raw/josaa/', import.meta.url);
const OUT = new URL('../src/data/', import.meta.url);
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function parseRows(html) {
  const rows = [];
  for (const tr of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]));
    if (cells.length === 7) rows.push(cells);
  }
  return rows;
}

async function buildData(year) {
  await Promise.all([buildFile(year, 'josaa-closing-ranks', toSeat, 5000), buildFile(year, 'josaa-iit-closing-ranks', toIitSeat, 2000)]);
}

async function buildFile(year, name, pick, atLeast) {
  const dir = new URL(`${year}/`, RAW);
  const rounds = (await readdir(dir)).filter((f) => /^round-\d+\.html$/.test(f));
  const out = { year: Number(year), source: '', fetchedAt: '', columns: 'institute, programme, quota, category, female, closing rank', institutes: [], programmes: [], quotas: [], categories: [], rounds: {} };
  const id = (list, name) => (list.includes(name) ? list.indexOf(name) : list.push(name) - 1);
  for (const f of rounds) {
    const n = f.match(/\d+/)[0];
    const meta = JSON.parse(await readFile(new URL(`round-${n}.meta.json`, dir), 'utf8'));
    const all = parseRows(await readFile(new URL(f, dir), 'utf8'));
    const seats = all.map(pick).filter(Boolean);
    if (all.length < 9000 || seats.length < atLeast) throw new Error(`${year} round ${n}: only ${all.length} rows, ${seats.length} usable`);
    out.source = meta.source;
    out.fetchedAt = meta.fetchedAt;
    out.rounds[n] = { officialRows: all.length, seats: seats.map((s) => [id(out.institutes, s.inst), id(out.programmes, s.prog), id(out.quotas, s.quota), id(out.categories, s.cat), s.female ? 1 : 0, s.close]) };
    console.log(`${year} round ${n}: ${all.length} official rows, ${seats.length} seat groups kept in ${name}`);
  }
  const body = JSON.stringify(out) + '\n';
  await writeFile(new URL(`${name}-${year}.json`, OUT), body);
}

const CANDIDATES_2026 = 1_538_468; // unique Paper 1 candidates, NTA press release of 20 April 2026
const load = async (y, name = 'josaa-closing-ranks') => JSON.parse(await readFile(new URL(`${name}-${y}.json`, OUT), 'utf8'));

async function writeGuides() {
  const [d25, d26] = await Promise.all([load(2025), load(2026)]);
  const [final25, final26] = [unpack(d25, 6), unpack(d26, 5)];
  const [c25, c26] = [changes(unpack(d25, 1), final25), changes(unpack(d26, 1), final26)];
  const N = CANDIDATES_2026;
  const guides = {
    'jee-main-percentile-for-nit': {
      'nit-other-state': T.nitOtherState(final26, N),
      'nit-home-state': T.nitHomeState(final26, N),
      'nit-branches': T.nitBranches(final26, N),
      'nit-categories': T.nitCseByCategory(final26),
      'nit-years': T.nitCseYears(final25, final26, 2025, 2026),
    },
    'jee-main-percentile-wise-colleges': {
      bands: T.percentileBands(final26, N),
      iiit: T.iiitTable(final26, N),
      gfti: T.gftiBeyond(final26, N, 95),
      'home-state': T.homeStateReach(final26, N),
      categories: T.categoryLastSeats(final26),
    },
    'josaa-round-1-vs-final-round-closing-ranks': {
      reach: T.reachTable(c25, c26, 2025, 2026),
      years: T.yearComparison(c25, c26, 2025, 2026),
      categories: T.movement(c26, T.CATEGORY_GROUPS),
      'nit-cse': T.cseMoves(c26, 'NIT'),
      'iiit-cse': T.cseMoves(c26, 'IIIT'),
    },
  };
  for (const [slug, blocks] of Object.entries(guides)) {
    const file = new URL(`../src/content/guides/${slug}.md`, import.meta.url);
    let md = await readFile(file, 'utf8');
    for (const [name, body] of Object.entries(blocks)) {
      const [start, end] = [`<!-- generated:${name}:start -->`, `<!-- generated:${name}:end -->`];
      const [a, b] = [md.indexOf(start), md.indexOf(end)];
      if (a === -1 || b < a) throw new Error(`Markers for "${name}" not found in ${slug}.md`);
      md = `${md.slice(0, a + start.length)}\n\n${body}\n\n${md.slice(b)}`;
    }
    await writeFile(file, md);
    console.log(`Updated ${slug}.md`);
  }
}

/** The browser only needs the last round of the latest year, with short names and each institute's home states. */
async function writePredictor(year, file, source, institute, branch) {
  const d = await load(year, source);
  const round = Math.max(...Object.keys(d.rounds).map(Number));
  const out = {
    year: d.year, round, source: d.source, fetchedAt: d.fetchedAt,
    institutes: d.institutes.map(institute),
    programmes: d.programmes.map(branch), quotas: d.quotas, categories: d.categories, seats: d.rounds[round].seats,
  };
  await writeFile(new URL(file, OUT), JSON.stringify(out) + '\n');
  console.log(`${file}: JoSAA ${year} round ${round}, ${out.seats.length} seat groups`);
}

if (process.argv[2] === 'guides') await writeGuides();
if (process.argv[2] === 'predictor') {
  const year = process.argv[3] ?? 2026;
  await writePredictor(year, 'predictor-cutoffs.json', 'josaa-closing-ranks',
    (i) => ({ name: shortName(i), type: kindOf(i), state: stateOf(i), home: homeQuotas(i) }), branchName);
  await writePredictor(year, 'predictor-iit-cutoffs.json', 'josaa-iit-closing-ranks',
    (i) => ({ name: iitShortName(i), type: /Science,/.test(i) ? 'IISc' : 'IIT', state: stateOf(i), home: {} }), iitBranchName);
}
const years = process.argv[2] !== 'data' ? [] : (await readdir(RAW)).filter((y) => /^\d{4}$/.test(y));
if (process.argv[2] === 'data') await Promise.all((process.argv[3] ? [process.argv[3]] : years).map(buildData));
