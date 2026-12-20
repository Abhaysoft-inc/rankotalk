// Canada study permit: proof of financial support (outside Quebec).
//
// Source: IRCC, "Study permit: Get the right documents - Proof of financial support", page dated 2026-08-28,
// read on 2026-12-21. Amounts are living expenses per year in Canadian dollars, by number of family members
// including the applicant. They exclude tuition and transportation, which must be shown on top.
// IRCC says the amounts are updated each year: check the page and update CURRENT when it changes.
// Quebec sets its own amounts (MIFI), so they are not calculated here.

export type FundsTable = { from: string; to: string | null; byFamilySize: number[]; eachAdditional: number };

export const CURRENT: FundsTable = {
  from: '2026-09-01',
  to: null,
  byFamilySize: [23448, 29192, 35888, 43572, 49419, 55736, 62054],
  eachAdditional: 6318,
};

export const PREVIOUS: FundsTable = {
  from: '2025-01-01',
  to: '2026-08-31',
  byFamilySize: [22895, 28502, 35040, 42543, 48252, 54420, 60589],
  eachAdditional: 6170,
};

/** Living expenses for a year, for a family of `size` people including the applicant. */
export function livingFunds(size: number, table: FundsTable = CURRENT): number {
  if (!Number.isInteger(size) || size < 1) throw new Error('Family size must be a whole number of 1 or more');
  const n = table.byFamilySize.length;
  return size <= n ? table.byFamilySize[size - 1] : table.byFamilySize[n - 1] + (size - n) * table.eachAdditional;
}

export type CanadaInput = {
  /** People coming, including the applicant. */
  familySize: number;
  /** First-year tuition in CAD. */
  tuition: number;
  /** Travel to and from Canada for everyone coming, in CAD. */
  transport: number;
  /** First-year tuition (and housing) already paid to the school, in CAD. */
  alreadyPaid: number;
  /** Scholarship for the first year, in CAD. */
  scholarship: number;
  /** Rupees for one Canadian dollar. */
  rate: number;
};

export type CanadaResult = {
  living: number;
  totalNeeded: number;
  covered: number;
  toShow: number;
  toShowInr: number;
};

export function calculateCanada(i: CanadaInput): CanadaResult {
  const living = livingFunds(i.familySize);
  const totalNeeded = living + i.tuition + i.transport;
  const covered = Math.min(totalNeeded, i.alreadyPaid + i.scholarship);
  const toShow = totalNeeded - covered;
  return { living, totalNeeded, covered, toShow, toShowInr: Math.round(toShow * i.rate) };
}

export const cad = (x: number) => 'CAD ' + Math.round(x).toLocaleString('en-CA');
export const inrFmt = (x: number) => '₹' + Math.round(x).toLocaleString('en-IN');
