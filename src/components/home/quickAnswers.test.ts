import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import d2026 from '../../data/josaa-closing-ranks-2026.json';
import { fmtPct, fmtRank, isCSE, kindOf, last, percentile, unpack, type Saved } from '../josaa/closingRanks';
import { QUICK_ANSWERS } from './quickAnswers';

const guide = (href: string) => readFileSync(`src/content${href}.md`, 'utf8').replace(/\*\*/g, '');
const answer = (part: string) => QUICK_ANSWERS.find((x) => x.href.includes(part))!.a;

describe('home page quick answers', () => {
  it('link to guides that exist', () => {
    for (const x of QUICK_ANSWERS) expect(existsSync(`src/content${x.href}.md`), x.href).toBe(true);
  });

  it('use only figures that the linked guide also gives', () => {
    for (const x of QUICK_ANSWERS) {
      const text = guide(x.href);
      for (const n of x.a.match(/\d[\d,.]*\d%?/g) ?? []) expect(text.includes(n), `${n} in ${x.href}`).toBe(true);
    }
  });

  it('quote the official NIT closing ranks', () => {
    const os = unpack(d2026 as unknown as Saved, 5).filter(
      (s) => kindOf(s.inst) === 'NIT' && s.quota === 'OS' && s.cat === 'OPEN' && !s.female,
    );
    for (const seat of [last(os)!, last(os.filter((s) => isCSE(s.prog)))!]) {
      expect(answer('percentile-for-nit')).toContain(`about ${fmtPct(percentile(seat.close, 1_538_468))} percentile (rank ${fmtRank(seat.close)})`);
    }
  });

  it('give the exam dates used in the exam pattern guide', () => {
    for (const dates of ['20, 21, 22, 23, 24 and 28 January 2027', '2, 3, 4, 5, 6 and 7 April 2027']) {
      expect(answer('exam-pattern')).toContain(dates);
      expect(guide('/guides/jee-main-exam-pattern')).toContain(dates);
    }
  });
});
