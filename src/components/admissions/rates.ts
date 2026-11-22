/**
 * Acceptance rate and yield from a college's Common Data Set section C1
 * (degree-seeking, first-time, first-year students who applied, were admitted and enrolled).
 */

export type RateInput = { applied: number; admitted: number; enrolled?: number };

export type RateResult =
  | { ok: true; acceptanceRate: number; yieldRate?: number; oneIn: number }
  | { ok: false; error: string };

const isCount = (n: number) => Number.isFinite(n) && Number.isInteger(n) && n >= 0;

/** Parses a count typed by a user: allows commas and spaces, returns NaN when empty or invalid. */
export function parseCount(s: string): number {
  const t = s.replace(/[\s,]/g, '');
  if (t === '' || !/^\d+$/.test(t)) return NaN;
  return Number(t);
}

/** Acceptance rate = admitted ÷ applied × 100. Yield = enrolled ÷ admitted × 100. */
export function computeRates({ applied, admitted, enrolled }: RateInput): RateResult {
  if (!isCount(applied) || applied === 0) return { ok: false, error: 'Enter the number of applicants (more than 0).' };
  if (!isCount(admitted)) return { ok: false, error: 'Enter the number of admitted students.' };
  if (admitted > applied) return { ok: false, error: 'Admitted cannot be more than applied. Check that both numbers are from the same year.' };
  const acceptanceRate = (admitted / applied) * 100;
  const oneIn = admitted > 0 ? applied / admitted : Infinity;
  if (enrolled === undefined || Number.isNaN(enrolled)) return { ok: true, acceptanceRate, oneIn };
  if (!isCount(enrolled)) return { ok: false, error: 'Enter the number of enrolled students as a whole number.' };
  if (enrolled > admitted) return { ok: false, error: 'Enrolled cannot be more than admitted.' };
  const yieldRate = admitted > 0 ? (enrolled / admitted) * 100 : 0;
  return { ok: true, acceptanceRate, yieldRate, oneIn };
}
