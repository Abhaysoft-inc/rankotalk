import { describe, expect, it } from 'vitest';
import { classify, isEligible, predict } from './predict';
import type { CutoffRow, PredictInput } from './types';

const row = (over: Partial<CutoffRow> = {}): CutoffRow => ({
  institute: 'Test NIT',
  slug: 'test-nit',
  type: 'NIT',
  state: 'Kerala',
  program: 'Computer Science and Engineering',
  category: 'OPEN',
  closingRank: 10000,
  quota: 'AI',
  female: false,
  ...over,
});
const input = (over: Partial<PredictInput> = {}): PredictInput => ({ rank: 9000, category: 'OPEN', gender: 'neutral', ...over });

describe('classify', () => {
  it('returns safe, moderate, reach and null by ratio', () => {
    expect(classify(8000, 10000)).toBe('safe');
    expect(classify(9500, 10000)).toBe('moderate');
    expect(classify(10000, 10000)).toBe('moderate');
    expect(classify(11000, 10000)).toBe('reach');
    expect(classify(12000, 10000)).toBeNull();
  });
});

describe('isEligible', () => {
  const hs = row({ quota: 'HS', quotaStates: ['Kerala'] });
  const os = row({ quota: 'OS', quotaStates: ['Kerala'] });

  it('gives home state seats only to home state candidates', () => {
    expect(isEligible(hs, input({ homeState: 'Kerala' }))).toBe(true);
    expect(isEligible(hs, input({ homeState: 'Punjab' }))).toBe(false);
    expect(isEligible(hs, input())).toBe(false);
  });
  it('gives other state seats to everyone except home state candidates', () => {
    expect(isEligible(os, input({ homeState: 'Kerala' }))).toBe(false);
    expect(isEligible(os, input({ homeState: 'Punjab' }))).toBe(true);
    expect(isEligible(os, input())).toBe(true);
  });
  it('gives female-only seats only to female candidates', () => {
    expect(isEligible(row({ female: true }), input())).toBe(false);
    expect(isEligible(row({ female: true }), input({ gender: 'female' }))).toBe(true);
    expect(isEligible(row({ female: false }), input({ gender: 'female' }))).toBe(true);
  });
});

describe('predict', () => {
  const rows = [row({ closingRank: 5000 }), row({ slug: 'b', closingRank: 20000 }), row({ slug: 'c', category: 'SC', closingRank: 900 })];

  it('only returns rows for the selected category', () => {
    expect(predict(input({ rank: 4000, category: 'SC' }), rows)).toHaveLength(0);
    expect(predict(input({ rank: 800, category: 'SC' }), rows).map((r) => r.slug)).toEqual(['c']);
  });
  it('sorts by closing rank and drops seats that are out of reach', () => {
    const out = predict(input({ rank: 4800 }), rows);
    expect(out.map((r) => [r.closingRank, r.chance])).toEqual([[5000, 'moderate'], [20000, 'safe']]);
    expect(predict(input({ rank: 9000 }), rows).map((r) => r.slug)).toEqual(['b']);
  });
  it('shows each branch once, using the easiest pool', () => {
    const out = predict(input({ gender: 'female' }), [row(), row({ female: true, closingRank: 14000 })]);
    expect(out.map((r) => [r.closingRank, r.female, r.chance])).toEqual([[14000, true, 'safe']]);
  });
  it('returns nothing for invalid ranks', () => {
    expect(predict(input({ rank: 0 }), rows)).toEqual([]);
    expect(predict(input({ rank: NaN }), rows)).toEqual([]);
  });
});
