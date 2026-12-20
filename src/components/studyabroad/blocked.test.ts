import { describe, expect, it } from 'vitest';
import { BAFOG_PARTS, PURPOSES, STUDENT_MONTHLY, calculateBlocked, eur, inr } from './blocked';
import type { BlockedInput } from './blocked';

// The worked example published on /study-abroad/germany-blocked-account-calculator (example rate, not a real rate).
const example: BlockedInput = {
  purpose: 'study',
  months: 12,
  scholarshipMonthly: 0,
  setupFee: 0,
  monthlyFee: 0,
  rate: 100,
  bufferPct: 0,
  bankChargesInr: 0,
};

describe('BAföG amounts', () => {
  it('add up to €992 a month for students', () => {
    expect(BAFOG_PARTS.map((p) => p.euro)).toEqual([475, 380, 102, 35]);
    expect(STUDENT_MONTHLY).toBe(992);
    expect(PURPOSES.study.monthly).toBe(992);
  });
  it('use €1,091 for university applicants and non-preparatory language courses', () => {
    expect(PURPOSES.applicant.monthly).toBe(1091);
    expect(PURPOSES.language.monthly).toBe(1091);
  });
});

describe('calculateBlocked', () => {
  it('matches the worked example: €11,904 for 12 months', () => {
    const r = calculateBlocked(example);
    expect(r.blocked).toBe(11904);
    expect(r.euroToSend).toBe(11904);
    expect(r.totalInr).toBe(1190400);
    expect(inr(r.totalInr)).toBe('₹11,90,400');
    expect(eur(r.blocked)).toBe('€11,904');
  });

  it('lowers the blocked amount by an accepted monthly scholarship', () => {
    const r = calculateBlocked({ ...example, scholarshipMonthly: 300 });
    expect(r.monthlyToBlock).toBe(692);
    expect(r.blocked).toBe(8304);
  });

  it('never goes below zero when a scholarship covers everything', () => {
    const r = calculateBlocked({ ...example, scholarshipMonthly: 1200 });
    expect(r.blocked).toBe(0);
  });

  it('adds provider fees, a currency buffer and bank charges', () => {
    const r = calculateBlocked({ ...example, setupFee: 50, monthlyFee: 5, bufferPct: 2, bankChargesInr: 1000 });
    expect(r.providerFees).toBe(110);
    expect(r.euroToSend).toBe(12014);
    expect(r.inrForEuro).toBe(1201400);
    expect(r.bufferInr).toBe(24028);
    expect(r.totalInr).toBe(1201400 + 24028 + 1000);
  });

  it('uses €1,091 a month for a university applicant', () => {
    expect(calculateBlocked({ ...example, purpose: 'applicant' }).blocked).toBe(13092);
  });

  it('handles a shorter period', () => {
    expect(calculateBlocked({ ...example, months: 6 }).blocked).toBe(5952);
  });
});
