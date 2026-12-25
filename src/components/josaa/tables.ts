/** Markdown tables for the closing-rank guides, built from the saved JoSAA data. Run by scripts/build-josaa-tables.mjs. */
import {
  BRANCHES, branchName, changes, fmtPct, fmtRank, isCSE, kindOf, last, percentile, quantile, rankFor, shortName,
  type Kind, type Seat,
} from './closingRanks.ts';

const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');

const gn = (seats: Seat[], cat = 'OPEN') => seats.filter((s) => s.cat === cat && !s.female);
const of = (seats: Seat[], kind: Kind) => seats.filter((s) => kindOf(s.inst) === kind);
const insts = (seats: Seat[]) => [...new Set(seats.map((s) => s.inst))];
const crl = (n: number, N: number) => [fmtRank(n), fmtPct(percentile(n, N))];
/** Seats that a candidate from any state can compete for. GFTI "OS" seats exclude only the institute's own state. */
export const anyState = (s: Seat) => s.quota === 'OS' || s.quota === 'AI';

const POOL: Record<string, string> = { HS: 'HS', GO: 'GO, Goa', JK: 'JK, J&K', LA: 'LA, Ladakh' };

function nitRows(seats: Seat[], N: number, label: (s: Seat) => string) {
  const groups = new Map<string, Seat[]>();
  for (const s of seats) groups.set(`${s.inst}|${s.quota}`, [...(groups.get(`${s.inst}|${s.quota}`) ?? []), s]);
  return [...groups.values()]
    .map((g) => ({ cse: g.find((s) => isCSE(s.prog)), end: last(g)!, name: label(g[0]) }))
    .sort((a, b) => (a.cse?.close ?? a.end.close) - (b.cse?.close ?? b.end.close))
    .map(({ cse, end, name }) => [name, ...(cse ? crl(cse.close, N) : ['–', '–']), ...crl(end.close, N), branchName(end.prog)]);
}
const NIT_HEAD = ['NIT', 'CSE closing rank', 'CSE percentile', 'Last B.Tech seat, closing rank', 'Last seat percentile', 'Branch of the last seat'];

export const nitOtherState = (seats: Seat[], N: number) =>
  table(NIT_HEAD, nitRows(of(gn(seats), 'NIT').filter((s) => s.quota === 'OS'), N, (s) => shortName(s.inst)));

export const nitHomeState = (seats: Seat[], N: number) =>
  table(['NIT (quota code)', ...NIT_HEAD.slice(1)], nitRows(of(gn(seats), 'NIT').filter((s) => s.quota !== 'OS'), N, (s) => `${shortName(s.inst)} (${POOL[s.quota]})`));

export function nitBranches(seats: Seat[], N: number) {
  const os = of(seats, 'NIT').filter((s) => s.quota === 'OS' && s.cat === 'OPEN');
  return table(
    ['Branch', 'NITs', 'Hardest to get', 'Middle NIT', 'Easiest to get', 'Middle NIT, female-only seats'],
    BRANCHES.map((b) => {
      const v = os.filter((s) => b.test(s.prog));
      const n = v.filter((s) => !s.female).map((s) => s.close);
      const f = v.filter((s) => s.female).map((s) => s.close);
      const cell = (r: number) => `${fmtRank(Math.round(r))} (${fmtPct(percentile(r, N))})`;
      return [b.label, n.length, cell(Math.min(...n)), cell(quantile(n, 0.5)), cell(Math.max(...n)), cell(quantile(f, 0.5))];
    }),
  );
}

export function nitCseByCategory(seats: Seat[]) {
  const os = of(seats, 'NIT').filter((s) => s.quota === 'OS' && !s.female && isCSE(s.prog));
  const at = (inst: string, cat: string) => os.find((s) => s.inst === inst && s.cat === cat)?.close;
  const cats = ['OPEN', 'EWS', 'OBC-NCL', 'SC', 'ST'];
  return table(
    ['NIT', 'OPEN (CRL)', 'EWS rank', 'OBC-NCL rank', 'SC rank', 'ST rank'],
    insts(os).sort((a, b) => (at(a, 'OPEN') ?? 0) - (at(b, 'OPEN') ?? 0))
      .map((i) => [shortName(i), ...cats.map((c) => { const r = at(i, c); return r ? fmtRank(r) : '–'; })]),
  );
}

export const BANDS = [99.5, 99, 98, 97, 96, 95, 94, 93, 92, 90, 85, 80];
/** Seat options (one branch at one institute) whose closing rank was at or after the rank for each percentile. */
export function bandCounts(seats: Seat[], N: number) {
  const open = gn(seats);
  return BANDS.map((p) => {
    const rank = rankFor(p, N);
    const reach = open.filter((s) => s.close >= rank);
    const nit = of(reach, 'NIT');
    return {
      p, rank,
      nitOther: nit.filter((s) => s.quota === 'OS'), nitHome: nit.filter((s) => s.quota !== 'OS'),
      iiit: of(reach, 'IIIT'), gfti: of(reach, 'GFTI').filter(anyState),
    };
  });
}
export function percentileBands(seats: Seat[], N: number) {
  const cell = (s: Seat[]) => (s.length ? `${s.length} at ${insts(s).length}` : 'None');
  return table(
    ['Percentile', 'Rank (about)', 'NIT, other state', 'NIT, home state (all states added up)', 'IIIT', 'GFTI, open to other states'],
    bandCounts(seats, N).map((b) => [b.p, fmtRank(b.rank), cell(b.nitOther), cell(b.nitHome), cell(b.iiit), cell(b.gfti)]),
  );
}

export const iiitTable = (seats: Seat[], N: number) =>
  table(['IIIT', ...NIT_HEAD.slice(1)], nitRows(of(gn(seats), 'IIIT'), N, (s) => shortName(s.inst)));

/** GFTIs that still had a general seat, open to other states, at the rank for a percentile. */
export function gftiBeyond(seats: Seat[], N: number, p: number) {
  const g = of(gn(seats), 'GFTI').filter((s) => anyState(s) && s.close >= rankFor(p, N));
  return table(
    ['GFTI', 'B.Tech options still open', 'Last closing rank', 'Percentile', 'Branch of the last seat'],
    insts(g).map((i) => ({ i, own: g.filter((s) => s.inst === i) })).map(({ i, own }) => ({ i, n: own.length, end: last(own)! }))
      .sort((a, b) => b.end.close - a.end.close)
      .map(({ i, n, end }) => [shortName(i), n, ...crl(end.close, N), branchName(end.prog)]),
  );
}

export function homeStateReach(seats: Seat[], N: number, levels = [95, 90, 85, 80]) {
  const hs = of(gn(seats), 'NIT').filter((s) => s.quota !== 'OS');
  const groups = [...new Set(hs.map((s) => `${s.inst}|${s.quota}`))].map((k) => hs.filter((s) => `${s.inst}|${s.quota}` === k));
  return table(
    ['NIT (quota code)', ...levels.map((p) => `Open at ${p}`)],
    groups.filter((g) => last(g)!.close >= rankFor(levels[0], N)).sort((a, b) => last(b)!.close - last(a)!.close)
      .map((g) => [`${shortName(g[0].inst)} (${POOL[g[0].quota]})`, ...levels.map((p) => g.filter((s) => s.close >= rankFor(p, N)).length || 'None')]),
  );
}

export function categoryLastSeats(seats: Seat[]) {
  const end = (cat: string, kind: Kind, f: (s: Seat) => boolean) => {
    const s = last(of(gn(seats, cat), kind).filter(f));
    return s ? `${fmtRank(s.close)} (${shortName(s.inst)})` : '–';
  };
  return table(
    ['Category', 'Last CSE seat at an NIT, other state', 'Last B.Tech seat at an NIT, other state', 'Last B.Tech seat at an IIIT'],
    ['EWS', 'OBC-NCL', 'SC', 'ST'].map((c) => [c, end(c, 'NIT', (s) => s.quota === 'OS' && isCSE(s.prog)), end(c, 'NIT', (s) => s.quota === 'OS'), end(c, 'IIIT', () => true)]),
  );
}

type Change = ReturnType<typeof changes>[number];
const pct = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
export const GROUPS: { label: string; test: (c: Change) => boolean }[] = (() => {
  const g = (label: string, kind: Kind, f: (s: Seat) => boolean) => ({ label, test: ({ seat: s }: Change) => s.cat === 'OPEN' && !s.female && kindOf(s.inst) === kind && f(s) });
  return [
    g('NIT, other state', 'NIT', (s) => s.quota === 'OS'),
    g('NIT, home state', 'NIT', (s) => s.quota !== 'OS'),
    g('IIIT', 'IIIT', () => true),
    g('GFTI', 'GFTI', () => true),
    ...BRANCHES.map((b) => g(`NIT other state: ${b.label}`, 'NIT', (s) => s.quota === 'OS' && b.test(s.prog))),
  ];
})();
export const CATEGORY_GROUPS = [
  ...['OPEN', 'EWS', 'OBC-NCL', 'SC', 'ST'].map((cat) => ({ label: cat, test: ({ seat: s }: Change) => s.cat === cat && !s.female && kindOf(s.inst) === 'NIT' && s.quota === 'OS' })),
  { label: 'OPEN, female-only', test: ({ seat: s }: Change) => s.cat === 'OPEN' && s.female && kindOf(s.inst) === 'NIT' && s.quota === 'OS' },
];

export function movement(all: Change[], groups: { label: string; test: (c: Change) => boolean }[]) {
  return table(
    ['Seats', 'Seat options compared', 'Middle change', 'Most seats fall between', 'No change'],
    groups.map(({ label, test }) => {
      const v = all.filter(test).map((c) => c.pct);
      return [label, v.length, pct(quantile(v, 0.5)), `${pct(quantile(v, 0.1))} and ${pct(quantile(v, 0.9))}`, v.filter((x) => x === 0).length];
    }),
  );
}

export function cseMoves(all: Change[], kind: Kind) {
  return table(
    [kind, 'Round 1', 'Final round', 'Change in ranks', 'Change'],
    all.filter(({ seat: s }) => kindOf(s.inst) === kind && s.cat === 'OPEN' && !s.female && anyState(s) && isCSE(s.prog)).sort((a, b) => a.to - b.to)
      .map((c) => [shortName(c.seat.inst), fmtRank(c.from), fmtRank(c.to), `+${fmtRank(c.to - c.from)}`, pct(c.pct)]),
  );
}

export function yearComparison(a: Change[], b: Change[], yearA: number, yearB: number) {
  const med = (all: Change[], t: (c: Change) => boolean) => pct(quantile(all.filter(t).map((c) => c.pct), 0.5));
  return table(['Seats', `Middle change, ${yearA}`, `Middle change, ${yearB}`], GROUPS.map((g) => [g.label, med(a, g.test), med(b, g.test)]));
}

/** Of the seats compared, how many ended with a closing rank at least x% past their round 1 closing rank. */
export const reached = (all: Change[], x: number) => (all.filter((c) => c.pct >= x).length / all.length) * 100;
export function reachTable(a: Change[], b: Change[], yearA: number, yearB: number) {
  const kinds = GROUPS.slice(0, 4);
  const share = (all: Change[], t: (c: Change) => boolean, x: number) => Math.round(reached(all.filter(t), x));
  return table(
    ['Your rank is past the Round 1 closing rank by', ...kinds.map((k) => k.label)],
    [5, 10, 15, 20, 25, 30, 40].map((x) => [`${x}%`, ...kinds.map((k) => `${share(b, k.test, x)}% (${share(a, k.test, x)}%)`)]),
  );
}

export function nitCseYears(older: Seat[], newer: Seat[], yearA: number, yearB: number) {
  const pick = (s: Seat[]) => gn(of(s, 'NIT')).filter((x) => x.quota === 'OS' && isCSE(x.prog));
  const old = new Map(pick(older).map((s) => [s.inst, s.close]));
  return table(
    ['NIT', `${yearA} closing rank`, `${yearB} closing rank`, 'Change in ranks'],
    pick(newer).sort((a, b) => a.close - b.close).map((s) => {
      const o = old.get(s.inst);
      return [shortName(s.inst), o ? fmtRank(o) : '–', fmtRank(s.close), o ? `${s.close > o ? '+' : '−'}${fmtRank(Math.abs(s.close - o))}` : '–'];
    }),
  );
}
