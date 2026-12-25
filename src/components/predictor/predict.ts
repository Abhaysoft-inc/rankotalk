import type { Chance, CutoffRow, PredictInput, PredictResult } from './types';

// "Safe" is a rank comfortably inside the closing rank, "moderate" is close to it, and "reach" is slightly outside it.
// Checked against JoSAA 2025 → 2026 final rounds in predictorData.test.ts.
export const BANDS = { safe: 0.85, moderate: 1.0, reach: 1.15 } as const;

/** Can this candidate compete for this seat? Home state seats need a matching state; other state seats exclude it. */
export function isEligible(row: CutoffRow, input: PredictInput): boolean {
  if (row.category !== input.category) return false;
  if (row.female && input.gender !== 'female') return false;
  if (row.quota === 'AI') return true;
  const isHome = !!input.homeState && !!row.quotaStates?.includes(input.homeState);
  return row.quota === 'OS' ? !isHome : isHome;
}

export function classify(rank: number, closing: number): Chance | null {
  const ratio = rank / closing;
  if (ratio <= BANDS.safe) return 'safe';
  if (ratio <= BANDS.moderate) return 'moderate';
  if (ratio <= BANDS.reach) return 'reach';
  return null;
}

/**
 * One result per institute and branch. When a candidate can use several pools for the same branch (female-only and
 * gender-neutral, or home state and all India), the pool with the easiest closing rank is shown.
 */
export function predict(input: PredictInput, rows: CutoffRow[]): PredictResult[] {
  if (!Number.isFinite(input.rank) || input.rank < 1) return [];

  const best = new Map<string, PredictResult>();
  for (const row of rows) {
    if (!isEligible(row, input)) continue;
    const chance = classify(input.rank, row.closingRank);
    if (!chance) continue;
    const key = `${row.slug}|${row.program}`;
    const seen = best.get(key);
    if (!seen || row.closingRank > seen.closingRank) best.set(key, { ...row, chance });
  }
  return [...best.values()].sort((a, b) => a.closingRank - b.closingRank);
}
