import type { CutoffRow, InstituteType, Quota } from './types';

/** Which JoSAA round both predictors use. A test checks this against the data files. */
export const SOURCE = { year: 2026, round: 5 } as const;

/** Compact files written by  node scripts/build-josaa-tables.mjs predictor */
export type PredictorFile = {
  year: number;
  round: number;
  source: string;
  fetchedAt: string;
  institutes: { name: string; type: InstituteType; state: string; home: Record<string, string[]> }[];
  programmes: string[];
  quotas: string[];
  categories: string[];
  seats: number[][];
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function toRows(d: PredictorFile): CutoffRow[] {
  const inst = d.institutes.map((i) => ({ ...i, slug: slugify(i.name), allHome: Object.values(i.home).flat() }));
  return d.seats.map(([i, p, q, c, f, close]) => {
    const quota = d.quotas[q] as Quota;
    return {
      institute: inst[i].name,
      slug: inst[i].slug,
      type: inst[i].type,
      state: inst[i].state,
      program: d.programmes[p],
      category: d.categories[c] as CutoffRow['category'],
      closingRank: close,
      quota,
      quotaStates: quota === 'AI' ? undefined : quota === 'OS' ? inst[i].allHome : inst[i].home[quota],
      female: f === 1,
    };
  });
}

/**
 * The only place the predictors get their data from.
 * Both files hold official JoSAA closing ranks: JEE Main ranks for NITs, IIITs and GFTIs, and JEE Advanced ranks for IITs and IISc.
 */
export async function loadCutoffs(exam: 'main' | 'advanced' = 'main'): Promise<CutoffRow[]> {
  const mod = exam === 'advanced'
    ? await import('../../data/predictor-iit-cutoffs.json')
    : await import('../../data/predictor-cutoffs.json');
  return toRows(mod.default as unknown as PredictorFile);
}
