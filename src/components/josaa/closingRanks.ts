/**
 * JoSAA opening and closing ranks: cleaning, filters and the numbers shown in the closing-rank guides.
 * Pure functions with no imports, so scripts/build-josaa-tables.mjs can run this file with Node's type stripping.
 *
 * Two rules matter everywhere:
 * - OPEN closing ranks are CRL ranks, so they can be turned into an approximate percentile.
 * - EWS, OBC-NCL, SC and ST closing ranks are CATEGORY ranks. Never turn those into a percentile.
 */

export type Quota = 'AI' | 'HS' | 'OS' | 'GO' | 'JK' | 'LA';
export type Kind = 'NIT' | 'IIIT' | 'GFTI';
/** One seat group: institute + programme + quota + category + gender pool. */
export type Seat = { inst: string; prog: string; quota: Quota; cat: string; female: boolean; close: number };

const isIIT = (inst: string) => /^Indian Institute of (Technology|Science,)/.test(inst);

/** JoSAA's own types: 31 NITs, 26 IIITs, and GFTIs. IIEST Shibpur, which JoSAA lists beside the NITs, is counted with the GFTIs. */
export function kindOf(inst: string): Kind {
  if (/National Institute of Technology/.test(inst)) return 'NIT';
  if (/Electronics and Information Technology/.test(inst)) return 'GFTI';
  if (/^International Institute of Information Technology/.test(inst)) return 'GFTI'; // Naya Raipur and Bhubaneswar
  if (/Institute of Information Technology/i.test(inst)) return 'IIIT';
  return 'GFTI';
}

/** B.Tech and dual degrees that include a B.Tech. B.Arch and B.Planning use Paper 2 ranks; BS/M.Sc and design are left out. */
export function isBTech(prog: string): boolean {
  if (/Bachelor of (Architecture|Planning|Design)/.test(prog)) return false;
  return /B\. ?Tech|(Bachelor|Master|Masters)( and Master)? (of|in) Technology/.test(prog);
}

/** Cells: institute, programme, quota, seat type, gender, opening, closing. Returns null for rows the guides do not use. */
export function toSeat(c: string[]): Seat | null {
  const [inst, prog, quota, cat, gender, , closing] = c;
  if (isIIT(inst) || !isBTech(prog) || /PwD/.test(cat)) return null;
  if (!/^\d+(\.0)?$/.test(closing)) return null; // "P" marks a preparatory-course rank
  return { inst, prog, quota: quota as Quota, cat, female: /^Female/.test(gender), close: Math.trunc(Number(closing)) };
}

/** Saved file: names are stored once and rows point to them, which keeps the file small. */
export type Saved = {
  year: number; source: string; fetchedAt: string;
  institutes: string[]; programmes: string[]; quotas: string[]; categories: string[];
  rounds: Record<string, { officialRows: number; seats: number[][] }>;
};

export function unpack(d: Saved, round: number): Seat[] {
  return d.rounds[round].seats.map(([i, p, q, c, f, close]) => ({
    inst: d.institutes[i], prog: d.programmes[p], quota: d.quotas[q] as Quota, cat: d.categories[c], female: f === 1, close,
  }));
}

export const seatKey = (s: Seat) => [s.inst, s.prog, s.quota, s.cat, s.female].join('|');

export function percentile(crl: number, candidates: number): number {
  return ((candidates - crl) / candidates) * 100;
}

export function rankFor(pct: number, candidates: number): number {
  return Math.ceil(((100 - pct) / 100) * candidates - 1e-6);
}

/** Rounded to two decimals, the same as the percentile vs rank calculator. */
export const fmtPct = (p: number) => p.toFixed(2);
export const fmtRank = (n: number) => n.toLocaleString('en-IN');

/** Linear-interpolated quantile. */
export function quantile(values: number[], q: number): number {
  const v = [...values].sort((a, b) => a - b);
  const i = (v.length - 1) * q;
  const lo = Math.floor(i);
  return v[lo] + (v[Math.min(lo + 1, v.length - 1)] - v[lo]) * (i - lo);
}

const SHORT: [RegExp, string][] = [
  [/^Dr\. B R Ambedkar.*Jalandhar$/, 'NIT Jalandhar'],
  [/^Malaviya.*/, 'MNIT Jaipur'],
  [/^Maulana Azad.*/, 'MANIT Bhopal'],
  [/^Motilal Nehru.*/, 'MNNIT Allahabad'],
  [/^Sardar Vallabhbhai.*/, 'SVNIT Surat'],
  [/^Visvesvaraya.*/, 'VNIT Nagpur'],
  [/^National Institute of Technology Karnataka.*/, 'NIT Surathkal'],
  [/^National Institute of Technology,? */, 'NIT '],
  [/^Atal Bihari.*/, 'ABV-IIITM Gwalior'],
  [/^Pt\. Dwarka.*/, 'IIITDM Jabalpur'],
  [/^Indian Institute of Information Technology, Design & Manufacturing, Kancheepuram/, 'IIITDM Kancheepuram'],
  [/^Indian Institute of Information Technology Design & Manufacturing Kurnool.*/, 'IIITDM Kurnool'],
  [/^Indian Institute of Information Technology, Vadodara International Campus.*/, 'IIIT Vadodara (Diu campus)'],
  [/^Institute of Engineering and Technology, Dr\. H\. S\. Gour.*/, 'Dr. H. S. Gour University, Sagar'],
  [/^School of Studies of Engineering and Technology, Guru Ghasidas.*/, 'Guru Ghasidas Vishwavidyalaya, Bilaspur'],
  [/^School of Engineering, Tezpur.*/, 'Tezpur University'],
  [/^Ghani Khan Choudhary.*/, 'GKCIET, Malda'],
  [/^Central institute of Technology Kokrajar.*/i, 'CIT Kokrajhar'],
  [/^CU Jharkhand$/, 'Central University of Jharkhand'],
  [/^Chhattisgarh Swami.*/, 'CSVTU Bhilai'],
  [/^Central University of Rajasthan.*/, 'Central University of Rajasthan'],
  [/^North Eastern Regional Institute.*/, 'NERIST, Arunachal Pradesh'],
  [/^Shri Mata Vaishno Devi.*/, 'Shri Mata Vaishno Devi University, Katra'],
  [/^National Institute of Food Technology Entrepreneurship and Management, /, 'NIFTEM '],
  [/^National Institute of Electronics and Information Technology, /, 'NIELIT '],
  [/^National Institute of Technical Teachers.*/, 'NITTTR Bhopal'],
  [/^National Institute of Advanced Manufacturing.*/, 'NIAMT Ranchi'],
  [/^Institute of Infrastructure, Technology.*/, 'IITRAM Ahmedabad'],
  [/^Indian Institute of Handloom Technology ?\(IIHT\), Varanasi$/, 'IIHT Varanasi'],
  [/^Indian Institute of Handloom Technology, Salem$/, 'IIHT Salem'],
  [/^Puducherry Technological University.*/, 'Puducherry Technological University'],
  [/^(Indian|International) Institute of Information Technology,? ?(\(IIIT\))?,? ?/i, 'IIIT '],
];

export function shortName(inst: string): string {
  for (const [re, name] of SHORT) {
    if (!re.test(inst)) continue;
    const s = name.endsWith(' ') ? inst.replace(re, name) : name;
    return s.startsWith('IIIT ') && !s.includes('(') ? tidyIIIT(s) : s;
  }
  return inst;
}

function tidyIIIT(s: string): string {
  if (/SENAPATI/i.test(s)) return 'IIIT Manipur';
  if (/Kilohrad/.test(s)) return 'IIIT Sonepat';
  if (/Sri City/.test(s)) return 'IIIT Sri City';
  return s.split(',')[0].trim();
}

/** "Computer Science and Engineering (4 Years, Bachelor of Technology)" → "Computer Science and Engineering" */
export function branchName(prog: string): string {
  const i = prog.search(/\s*\(\d Years/);
  const dual = /\(5 Years/.test(prog) ? ' (5-year dual degree)' : '';
  const name = (i === -1 ? prog : prog.slice(0, i))
    .replace(/^B\. ?Tech\.? (in )?/, '')
    .replace(/Information Technology-Business Informatics.*/, 'IT-Business Informatics with MBA')
    .replace(/\(\s+/g, '(')
    .trim();
  return (name === name.toUpperCase() ? name.toLowerCase().replace(/(^|\s)\w/g, (m) => m.toUpperCase()) : name) + dual;
}

/** The plain four-year branch, so tables compare the same programme everywhere. */
export const BRANCHES: { label: string; test: (p: string) => boolean }[] = [
  { label: 'Computer Science and Engineering', test: (p) => p.startsWith('Computer Science and Engineering (4 Years') },
  { label: 'Electronics and Communication Engineering', test: (p) => p.startsWith('Electronics and Communication Engineering (4 Years') },
  { label: 'Electrical Engineering (including EEE)', test: (p) => /^Electrical( and Electronics)? Engineering \(4 Years/.test(p) },
  { label: 'Mechanical Engineering', test: (p) => p.startsWith('Mechanical Engineering (4 Years') },
  { label: 'Chemical Engineering', test: (p) => p.startsWith('Chemical Engineering (4 Years') },
  { label: 'Civil Engineering', test: (p) => p.startsWith('Civil Engineering (4 Years') },
];
export const isCSE = BRANCHES[0].test;

export const last = (seats: Seat[]): Seat | undefined =>
  seats.reduce<Seat | undefined>((m, s) => (!m || s.close > m.close ? s : m), undefined);

/** Closing-rank change between two rounds, matched on the exact seat group. */
export function changes(first: Seat[], final: Seat[]): { seat: Seat; from: number; to: number; pct: number }[] {
  const before = new Map(first.map((s) => [seatKey(s), s.close]));
  return final.flatMap((seat) => {
    const from = before.get(seatKey(seat));
    return from ? [{ seat, from, to: seat.close, pct: (seat.close / from - 1) * 100 }] : [];
  });
}
