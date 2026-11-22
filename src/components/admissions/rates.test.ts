import { describe, expect, it } from 'vitest';
import { computeRates, parseCount } from './rates';

describe('parseCount', () => {
  it('reads whole numbers with commas or spaces', () => {
    expect(parseCount('40,000')).toBe(40000);
    expect(parseCount(' 6 000 ')).toBe(6000);
  });

  it('returns NaN for empty or invalid input', () => {
    expect(parseCount('')).toBeNaN();
    expect(parseCount('12.5')).toBeNaN();
    expect(parseCount('abc')).toBeNaN();
  });
});

describe('computeRates', () => {
  it('computes acceptance rate and 1-in-N', () => {
    const r = computeRates({ applied: 40000, admitted: 6000 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.acceptanceRate).toBeCloseTo(15, 6);
      expect(r.oneIn).toBeCloseTo(6.6667, 3);
      expect(r.yieldRate).toBeUndefined();
    }
  });

  it('computes yield when enrolled is given', () => {
    const r = computeRates({ applied: 40000, admitted: 6000, enrolled: 2100 });
    expect(r.ok && r.yieldRate).toBeCloseTo(35, 6);
  });

  it('rejects impossible inputs', () => {
    expect(computeRates({ applied: 0, admitted: 0 }).ok).toBe(false);
    expect(computeRates({ applied: 100, admitted: 200 }).ok).toBe(false);
    expect(computeRates({ applied: 100, admitted: 50, enrolled: 60 }).ok).toBe(false);
    expect(computeRates({ applied: NaN, admitted: 5 }).ok).toBe(false);
  });

  it('handles zero admitted', () => {
    const r = computeRates({ applied: 100, admitted: 0, enrolled: 0 });
    expect(r.ok && r.acceptanceRate).toBe(0);
  });
});
