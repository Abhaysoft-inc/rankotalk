import { describe, expect, it } from 'vitest';
import data from '../../data/josaa-closing-ranks-2026.json';
import { branchName, changes, fmtPct, isCSE, last, isBTech, kindOf, percentile, quantile, rankFor, shortName, toSeat, unpack, type Saved, type Seat } from './closingRanks';
import { bandCounts, nitCseByCategory, nitHomeState, nitOtherState, percentileBands } from './tables';

const N = 1_538_468;
const BT = '(4 Years, Bachelor of Technology)';
const cells = (over: Record<number, string> = {}) =>
  Object.assign(['National Institute of Technology, Warangal', `Civil Engineering ${BT}`, 'OS', 'OPEN', 'Gender-Neutral', '10', '20'], over);
const r5 = unpack(data as Saved, 5);
const r1 = unpack(data as Saved, 1);

describe('cleaning', () => {
  it('drops seats that do not use the JEE Main Paper 1 rank', () => {
    expect(toSeat(cells({ 0: 'Indian Institute of Technology Bombay' }))).toBeNull();
    expect(toSeat(cells({ 0: 'Indian Institute of Science, Bangalore' }))).toBeNull();
    expect(toSeat(cells({ 1: 'Architecture (5 Years, Bachelor of Architecture)' }))).toBeNull();
    expect(toSeat(cells({ 3: 'OPEN (PwD)' }))).toBeNull();
    expect(toSeat(cells({ 6: '109P' }))).toBeNull();
  });
  it('keeps IIITs, IIEST and ranks written as decimals', () => {
    expect(toSeat(cells({ 0: 'Indian Institute of Information Technology Guwahati' }))).not.toBeNull();
    expect(toSeat(cells({ 0: 'Indian Institute of Engineering Science and Technology, Shibpur' }))).not.toBeNull();
    expect(toSeat(cells({ 6: '1390116.0' }))?.close).toBe(1390116);
  });
  it('recognises B.Tech programmes', () => {
    expect(isBTech('X (5 Years, Bachelor and Master of Technology (Dual Degree))')).toBe(true);
    expect(isBTech('X (4 Years, B. Tech / B. Tech (Hons.))')).toBe(true);
    expect(isBTech('Chemistry (5 Years, Integrated Master of Science)')).toBe(false);
  });
  it('sorts institutes into types', () => {
    expect(kindOf('Dr. B R Ambedkar National Institute of Technology, Jalandhar')).toBe('NIT');
    expect(kindOf('National Institute of Technical Teachers Training and Research Bhopal')).toBe('GFTI');
    expect(kindOf('National Institute of Electronics and Information Technology, Patna (Bihar)')).toBe('GFTI');
    expect(kindOf('International Institute of Information Technology, Naya Raipur')).toBe('GFTI');
    expect(kindOf('Indian Institute of Information Technology Guwahati')).toBe('IIIT');
    expect(shortName('National Institute of Technology Karnataka, Surathkal')).toBe('NIT Surathkal');
    expect(branchName(`Civil Engineering ${BT}`)).toBe('Civil Engineering');
  });
});

describe('numbers', () => {
  it('converts between rank and percentile', () => {
    expect(rankFor(95, N)).toBe(76_924);
    expect(fmtPct(percentile(38_462, N))).toBe('97.50');
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
  });
  it('matches changes on the exact seat group', () => {
    const s: Seat = { inst: 'A', prog: 'B', quota: 'OS', cat: 'OPEN', female: false, close: 100 };
    expect(changes([s], [{ ...s, close: 115 }, { ...s, quota: 'HS', close: 5 }])).toHaveLength(1);
    expect(changes([s], [{ ...s, close: 115 }])[0].pct).toBeCloseTo(15, 6);
  });
});

// These lock the statements made in the guides. If one fails after a data refresh, the guide text must change too.
describe('claims in the guides (2026 final round, OPEN gender-neutral)', () => {
  const band = (p: number) => bandCounts(r5, N).find((b) => b.p === p)!;
  it('has 31 NITs, 26 IIITs (the same as the lists on the JoSAA site) and 54 GFTIs', () => {
    const count = (k: string) => new Set(r5.filter((s) => kindOf(s.inst) === k).map((s) => s.inst)).size;
    expect([count('NIT'), count('IIIT'), count('GFTI')]).toEqual([31, 26, 54]);
  });
  it('no other-state NIT or IIIT seat is left at 95 percentile, and no any-state GFTI seat at 90', () => {
    expect(band(95).nitOther).toHaveLength(0);
    expect(band(95).iiit).toHaveLength(0);
    expect(band(96).nitOther.length).toBeGreaterThan(0);
    expect(band(92).gfti.length).toBeGreaterThan(0);
    expect(band(90).gfti).toHaveLength(0);
    expect(band(90).nitHome.length).toBeGreaterThan(0);
  });
  it('no general gender-neutral closing rank got tighter from round 1 to round 5', () => {
    const c = changes(r1, r5).filter((x) => x.seat.cat === 'OPEN' && !x.seat.female);
    expect(c).toHaveLength(1032);
    expect(c.filter((x) => x.to < x.from)).toHaveLength(0);
  });
  it('tables have a row for every NIT', () => {
    expect(nitOtherState(r5, N).split('\n')).toHaveLength(33);
    expect(nitCseByCategory(r5).split('\n')).toHaveLength(33);
    expect(nitHomeState(r5, N)).toContain('NIT Srinagar (LA, Ladakh)');
    expect(percentileBands(r5, N)).not.toContain('NaN');
  });
  it('matches the headline ranks used in the guides and on the percentile vs rank page', () => {
    const open = r5.filter((s) => s.cat === 'OPEN' && !s.female);
    const os = open.filter((s) => kindOf(s.inst) === 'NIT' && s.quota === 'OS');
    const cse = os.filter((s) => isCSE(s.prog)).map((s) => s.close);
    expect([Math.min(...cse), quantile(cse, 0.5), Math.max(...cse)]).toEqual([1373, 13866, 43239]);
    expect(cse.filter((r) => percentile(r, N) >= 99)).toHaveLength(17);
    expect(last(os)!.close).toBe(64_980);
    expect(last(open.filter((s) => kindOf(s.inst) === 'IIIT'))!.close).toBe(70_610);
    expect(last(open.filter((s) => kindOf(s.inst) === 'GFTI' && ['OS', 'AI'].includes(s.quota)))!.close).toBe(132_404);
  });
  it('finds 13 of 297 branches where the home state pool closed earlier', () => {
    const nit = r5.filter((s) => s.cat === 'OPEN' && !s.female && kindOf(s.inst) === 'NIT');
    const os = new Map(nit.filter((s) => s.quota === 'OS').map((s) => [s.inst + s.prog, s.close]));
    const both = nit.filter((s) => s.quota === 'HS' && os.has(s.inst + s.prog));
    expect([both.filter((s) => s.close < os.get(s.inst + s.prog)!).length, both.length]).toEqual([13, 297]);
  });
});
