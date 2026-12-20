import { describe, expect, it } from 'vitest';
import { CURRENT, PREVIOUS, calculateCanada, cad, inrFmt, livingFunds } from './canada';
import type { CanadaInput } from './canada';

// The worked example on /study-abroad/canada-proof-of-funds-calculator (example tuition and rate, not real figures).
const example: CanadaInput = { familySize: 1, tuition: 20000, transport: 2000, alreadyPaid: 0, scholarship: 0, rate: 60 };

describe('livingFunds', () => {
  it('matches the IRCC table from 1 September 2026', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => livingFunds(n))).toEqual([23448, 29192, 35888, 43572, 49419, 55736, 62054]);
  });
  it('adds CAD 6,318 for each family member above 7', () => {
    expect(livingFunds(8)).toBe(62054 + 6318);
    expect(livingFunds(9)).toBe(62054 + 2 * 6318);
  });
  it('matches the IRCC examples: 3 people need 35,888 now and 35,040 before', () => {
    expect(livingFunds(3, CURRENT)).toBe(35888);
    expect(livingFunds(3, PREVIOUS)).toBe(35040);
    expect(livingFunds(1, PREVIOUS)).toBe(22895);
  });
  it('rejects a family size below 1', () => {
    expect(() => livingFunds(0)).toThrow();
  });
});

describe('calculateCanada', () => {
  it('adds living costs, tuition and travel', () => {
    const r = calculateCanada(example);
    expect(r.living).toBe(23448);
    expect(r.totalNeeded).toBe(45448);
    expect(r.toShow).toBe(45448);
    expect(r.toShowInr).toBe(2726880);
    expect(cad(r.toShow)).toBe('CAD 45,448');
    expect(inrFmt(r.toShowInr)).toBe('₹27,26,880');
  });
  it('subtracts tuition already paid and a scholarship', () => {
    const r = calculateCanada({ ...example, alreadyPaid: 10000, scholarship: 5000 });
    expect(r.covered).toBe(15000);
    expect(r.toShow).toBe(30448);
  });
  it('never goes below zero', () => {
    expect(calculateCanada({ ...example, scholarship: 100000 }).toShow).toBe(0);
  });
});
