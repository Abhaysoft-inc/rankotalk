import { describe, expect, it } from 'vitest';
import file from '../../data/predictor-cutoffs.json';
import d25 from '../../data/josaa-closing-ranks-2025.json';
import d26 from '../../data/josaa-closing-ranks-2026.json';
import { branchName, changes, isCSE, quantile, shortName, unpack, type Saved } from '../josaa/closingRanks';
import iitFile from '../../data/predictor-iit-cutoffs.json';
import iit25 from '../../data/josaa-iit-closing-ranks-2025.json';
import iit26 from '../../data/josaa-iit-closing-ranks-2026.json';
import { iitBranchName, iitCseRanks, iitOpenAt, iitShortName, toIitSeat } from '../josaa/iit';
import { SOURCE, toRows, type PredictorFile } from './data';
import { homeQuotas, stateOf } from './institutes';
import { BANDS, predict } from './predict';
import { STATES } from './states';

const rows = toRows(file as unknown as PredictorFile);
const official = unpack(d26 as Saved, SOURCE.round);
const find = (rank: number, homeState: string | undefined, institute: string, program = 'Computer Science and Engineering', gender: 'neutral' | 'female' = 'neutral') =>
  predict({ rank, category: 'OPEN', gender, homeState }, rows).find((r) => r.institute === institute && r.program === program);

describe('predictor data file', () => {
  it('holds every seat of the official final round, unchanged', () => {
    expect([file.year, file.round]).toEqual([SOURCE.year, SOURCE.round]);
    expect(Math.max(...Object.keys(d26.rounds).map(Number))).toBe(SOURCE.round);
    const a = rows.map((r) => [r.institute, r.program, r.quota, r.category, r.female, r.closingRank].join('|'));
    const b = official.map((s) => [shortName(s.inst), branchName(s.prog), s.quota, s.cat, s.female, s.close].join('|'));
    expect(a).toEqual(b);
  });
  it('covers 31 NITs, 26 IIITs and 54 GFTIs, each with its own name', () => {
    const count = (t: string) => file.institutes.filter((i) => i.type === t).length;
    expect([count('NIT'), count('IIIT'), count('GFTI')]).toEqual([31, 26, 54]);
    expect(new Set(rows.map((r) => r.slug)).size).toBe(111);
  });
  it('knows the state of every institute and who may use every home state seat', () => {
    for (const i of d26.institutes) expect(STATES).toContain(stateOf(i));
    for (const r of rows) {
      if (r.quota === 'AI') continue;
      expect(r.quotaStates?.length, `${r.institute} ${r.quota}`).toBeGreaterThan(0);
      for (const s of r.quotaStates!) expect(STATES).toContain(s);
    }
  });
  it('gives every state and union territory a home NIT', () => {
    const nits = d26.institutes.filter((_, i) => file.institutes[i].type === 'NIT');
    const covered = nits.flatMap((i) => Object.values(homeQuotas(i)).flat());
    expect([...new Set(covered)].sort()).toEqual([...STATES].sort());
    expect(covered).toHaveLength(STATES.length); // and only one each
  });
});

describe('real predictions', () => {
  it('uses the right quota for the home state', () => {
    expect(find(40000, 'Puducherry', 'NIT Puducherry')).toMatchObject({ closingRank: 65630, quota: 'HS', chance: 'safe' });
    expect(find(40000, 'Kerala', 'NIT Puducherry')).toBeUndefined();
    expect(find(15000, 'Kerala', 'NIT Puducherry')).toMatchObject({ closingRank: 19869, quota: 'OS' });
    expect(find(30000, 'Goa', 'NIT Goa')).toMatchObject({ closingRank: 37679, quota: 'GO' });
    expect(find(25000, 'Lakshadweep', 'NIT Goa')).toMatchObject({ closingRank: 26898, quota: 'HS' });
    expect(find(100000, 'Ladakh', 'NIT Srinagar')).toMatchObject({ closingRank: 202569, quota: 'LA' });
  });
  it('uses the real female-only closing rank', () => {
    expect(find(19000, 'Kerala', 'NIT Goa', undefined, 'female')).toMatchObject({ closingRank: 20501, female: true });
  });
});

// The figures quoted on /jee-main-college-predictor and /methodology. If one fails after a data update, rewrite the text.
describe('claims on the predictor pages', () => {
  const ch = changes(unpack(d25 as Saved, 6), official);
  const stillOpen = (ratio: number, cat?: string) => {
    const x = ch.filter((c) => !cat || c.seat.cat === cat);
    return Math.round((100 * x.filter((c) => c.to / c.from >= ratio).length) / x.length);
  };
  it('Safe, Moderate and Reach, 2025 ranks tested on 2026', () => {
    expect(ch).toHaveLength(6924);
    expect([stillOpen(BANDS.safe), stillOpen(BANDS.moderate), stillOpen(BANDS.reach)]).toEqual([89, 63, 23]);
    expect([stillOpen(BANDS.safe, 'OPEN'), stillOpen(BANDS.safe, 'SC'), stillOpen(BANDS.safe, 'ST')]).toEqual([92, 87, 77]);
  });
  it('OPEN closing ranks relaxed from 2025 to 2026, by different amounts', () => {
    const mid = (test: (p: string) => boolean) => {
      const x = ch.filter((c) => c.seat.cat === 'OPEN' && test(c.seat.prog)).map((c) => c.pct);
      return Math.round(quantile(x, 0.5));
    };
    expect([mid(isCSE), mid((p) => p.startsWith('Civil Engineering ('))]).toEqual([9, 3]);
  });
  it('85 percentile: only home state NIT seats for General', () => {
    const nit = rows.filter((r) => r.type === 'NIT' && r.category === 'OPEN');
    expect(Math.max(...nit.filter((r) => r.quota === 'OS' && !r.female).map((r) => r.closingRank))).toBe(64980);
    expect(Math.max(...nit.filter((r) => r.quota === 'OS').map((r) => r.closingRank))).toBeLessThan(230770);
    const reach = [...new Set(nit.filter((r) => r.quota !== 'OS' && r.closingRank >= 230770).map((r) => r.institute))].sort();
    expect(reach).toEqual(['NIT Agartala', 'NIT Manipur', 'NIT Meghalaya', 'NIT Mizoram', 'NIT Puducherry', 'NIT Sikkim', 'NIT Srinagar']);
  });
});

describe('JEE Advanced (IIT) predictor', () => {
  const iitRows = toRows(iitFile as unknown as PredictorFile);
  const iit = unpack(iit26 as Saved, SOURCE.round);
  const cells = (over: Record<number, string> = {}) =>
    Object.assign(['Indian Institute of Technology Goa', 'Civil Engineering (4 Years, Bachelor of Technology)', 'AI', 'OPEN', 'Gender-Neutral', '10', '20'], over);

  it('keeps only seats that use the JEE Advanced rank alone', () => {
    expect(toIitSeat(cells())).not.toBeNull();
    expect(toIitSeat(cells({ 0: 'Indian Institute of Science, Bangalore' }))).not.toBeNull();
    expect(toIitSeat(cells({ 1: 'Physics (4 Years, Bachelor of Science)' }))).not.toBeNull();
    expect(toIitSeat(cells({ 0: 'Indian Institute of Information Technology Guwahati' }))).toBeNull();
    expect(toIitSeat(cells({ 1: 'Architecture (5 Years, Bachelor of Architecture)' }))).toBeNull();
    expect(toIitSeat(cells({ 3: 'OPEN (PwD)' }))).toBeNull();
    expect(toIitSeat(cells({ 6: '109P' }))).toBeNull();
  });
  it('holds every seat of the official final round, unchanged, at 23 IITs and IISc', () => {
    expect([iitFile.year, iitFile.round]).toEqual([SOURCE.year, SOURCE.round]);
    const a = iitRows.map((r) => [r.institute, r.program, r.quota, r.category, r.female, r.closingRank].join('|'));
    expect(a).toEqual(iit.map((s) => [iitShortName(s.inst), iitBranchName(s.prog), s.quota, s.cat, s.female, s.close].join('|')));
    expect(new Set(a.map((k) => k.split('|').slice(0, 5).join('|'))).size).toBe(2969); // no two programmes share a name
    expect(iitFile.institutes.filter((i) => i.type === 'IIT')).toHaveLength(23);
    for (const i of iitFile.institutes) expect(STATES).toContain(i.state);
  });
  it('uses the real gender pools and ignores home state', () => {
    const cse = (rank: number, gender: 'neutral' | 'female', homeState?: string) =>
      predict({ rank, category: 'OPEN', gender, homeState }, iitRows).find((r) => r.institute === 'IIT Goa' && r.program === 'Computer Science and Engineering');
    expect(cse(7000, 'neutral')).toMatchObject({ closingRank: 7024, chance: 'moderate' });
    expect(cse(7000, 'neutral', 'Goa')).toMatchObject({ closingRank: 7024 });
    expect(cse(7000, 'female')).toMatchObject({ closingRank: 13954, female: true, chance: 'safe' });
    expect(cse(12000, 'neutral')).toBeUndefined();
  });

  // The figures quoted on /jee-advanced-college-predictor and /methodology.
  it('page figures: label test, 2025 ranks tested on 2026', () => {
    const ch = changes(unpack(iit25 as Saved, 6), iit);
    const stillOpen = (ratio: number, cat?: string) => {
      const x = ch.filter((c) => !cat || c.seat.cat === cat);
      return Math.round((100 * x.filter((c) => c.to / c.from >= ratio).length) / x.length);
    };
    expect(ch).toHaveLength(2705);
    expect([stillOpen(BANDS.safe), stillOpen(BANDS.moderate), stillOpen(BANDS.reach), stillOpen(BANDS.safe, 'ST')]).toEqual([91, 62, 17, 80]);
  });
  it('page figures: CSE and rank 10,000', () => {
    const cse = iitCseRanks(iit);
    expect(cse).toHaveLength(23);
    const at = (name: string) => cse.find((c) => c.iit === name)?.neutral;
    expect(['IIT Bombay', 'IIT Delhi', 'IIT Madras', 'IIT Kanpur', 'IIT Kharagpur'].map(at)).toEqual([67, 128, 151, 283, 509]);
    expect(cse[22]).toMatchObject({ iit: 'IIT Bhilai', neutral: 8886 });
    expect(Math.max(...iitRows.filter((r) => r.category === 'OPEN' && !r.female && /^Computer Science/.test(r.program)).map((r) => r.closingRank))).toBe(8886);
    expect(iitOpenAt(iit, 10000)).toEqual({ programmes: 114, total: 316, iits: 21 });
    expect(iitOpenAt(iit, 18977).programmes).toBe(1);
    expect(iitOpenAt(iit, 18978).programmes).toBe(0);
    const open = (i: string, p: string, f = false) => iitRows.find((r) => r.institute === i && r.program === p && r.category === 'OPEN' && r.female === f)?.closingRank;
    expect([open('IIT Ropar', 'Mechanical Engineering'), open('IIT Palakkad', 'Electrical Engineering')]).toEqual([10069, 10926]);
    expect(open('IIT Jammu', 'Civil Engineering', true)).toBe(29824);
    expect(Math.max(...iitRows.filter((r) => r.category === 'OPEN' && r.female).map((r) => r.closingRank))).toBe(29824);
  });
});
