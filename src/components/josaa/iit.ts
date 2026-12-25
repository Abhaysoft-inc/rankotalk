/**
 * JoSAA closing ranks for the 23 IITs and IISc Bangalore, which use JEE Advanced ranks.
 * Pure functions with no imports except types, so scripts/build-josaa-tables.mjs can run this file directly.
 */
import type { Seat } from './closingRanks';

/**
 * B.Tech, BS and dual degrees. Left out: B.Arch (needs the Architecture Aptitude Test as well), PwD seats, and
 * preparatory-course ranks, which end in "P".
 */
export function toIitSeat(c: string[]): Seat | null {
  const [inst, prog, quota, cat, gender, , closing] = c;
  if (!/^Indian Institute of (Technology|Science,)/.test(inst)) return null;
  if (/Bachelor of Architecture/.test(prog) || /PwD/.test(cat) || !/^\d+(\.0)?$/.test(closing)) return null;
  return { inst, prog, quota: quota as Seat['quota'], cat, female: /^Female/.test(gender), close: Math.trunc(Number(closing)) };
}

/** "Indian Institute of Technology (BHU) Varanasi" → "IIT (BHU) Varanasi" */
export function iitShortName(inst: string): string {
  return inst.replace(/^Indian Institute of Technology /, 'IIT ').replace(/^Indian Institute of Science, /, 'IISc ');
}

/** Branch name with the degree added when it is not a four-year B.Tech, because some IITs offer both. */
export function iitBranchName(prog: string): string {
  const m = /^(.*?)\s*\((\d) Years, (.*)\)$/.exec(prog);
  if (!m) return prog;
  const [, name, years, degree] = m;
  if (years === '4') {
    const plain = name.replace(/^(B\.Tech|BS) in /, '');
    return degree === 'Bachelor of Science' ? `${plain} (BS)` : plain;
  }
  if (/^(B\. ?Tech|BS in)/.test(name)) return `${name} (5-year)`;
  if (/Master of Science/.test(degree)) return `${name} (5-year BS-MS)`;
  if (degree === 'Integrated Master of Technology') return `${name} (5-year integrated M.Tech)`;
  return `${name} (5-year dual degree)`;
}

/** The plain four-year B.Tech in CSE. */
export const isIitCse = (prog: string) => prog === 'Computer Science and Engineering (4 Years, Bachelor of Technology)';

const isIit = (s: Seat) => !/Science,/.test(s.inst);

/** OPEN closing ranks of four-year B.Tech CSE at each IIT, most competitive first. */
export function iitCseRanks(seats: Seat[]): { iit: string; neutral: number; female?: number }[] {
  const cse = seats.filter((s) => s.cat === 'OPEN' && isIitCse(s.prog) && isIit(s));
  return cse
    .filter((s) => !s.female)
    .map((s) => ({ iit: iitShortName(s.inst), neutral: s.close, female: cse.find((f) => f.female && f.inst === s.inst)?.close }))
    .sort((a, b) => a.neutral - b.neutral);
}

/** How many OPEN gender-neutral programmes at the 23 IITs closed at or after a CRL rank, and at how many IITs. */
export function iitOpenAt(seats: Seat[], rank: number): { programmes: number; total: number; iits: number } {
  const all = seats.filter((s) => s.cat === 'OPEN' && !s.female && isIit(s));
  const open = all.filter((s) => s.close >= rank);
  return { programmes: open.length, total: all.length, iits: new Set(open.map((s) => s.inst)).size };
}
