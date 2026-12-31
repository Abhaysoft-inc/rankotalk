import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../../data/marks-percentile-shifts-2026.json';
import {
  buildExamDayMarkdown,
  buildShiftMarkdown,
  buildSummaryMarkdown,
  buildTopRankMarkdown,
  easiestAndToughest,
  marksForPercentile,
  marksSpread,
  percentileAt,
  percentileSpread,
  rankForPercentile,
  shiftHeading,
  shiftName,
  shiftSlug,
  type ShiftData,
} from './shiftTables';

const rows = [
  { marks: 100, percentile: 90, rank: 1 },
  { marks: 110, percentile: 95, rank: 1 },
  { marks: 120, percentile: 99, rank: 1 },
];

describe('names and anchors', () => {
  it('formats shift names and headings', () => {
    expect(shiftName('2026-04-06_S1')).toBe('6 Apr 2026, Shift 1');
    expect(shiftHeading('2026-01-21_S2')).toBe('21 January 2026 Shift 2: marks vs percentile');
  });

  it('matches the anchor Astro generates for the heading', () => {
    expect(shiftSlug('2026-04-06_S1')).toBe('6-april-2026-shift-1-marks-vs-percentile');
  });
});

describe('interpolation', () => {
  it('interpolates percentile between rows', () => {
    expect(percentileAt(rows, 105)).toBeCloseTo(92.5, 6);
    expect(percentileAt(rows, 50)).toBe(90);
    expect(percentileAt(rows, 200)).toBe(99);
  });

  it('finds the lowest whole marks for a target percentile', () => {
    expect(marksForPercentile(rows, 95)).toBe(110);
    expect(marksForPercentile(rows, 97)).toBe(115);
    expect(marksForPercentile(rows, 96)).toBe(113); // 110 + 2.5 rounded up
    expect(marksForPercentile(rows, 99.5)).toBeNull();
    expect(marksForPercentile(rows, 80)).toBe(100);
  });

  it('computes rank from percentile', () => {
    expect(rankForPercentile(99, 1_538_468)).toBe(15_385);
    expect(rankForPercentile(100, 1_538_468)).toBe(1);
  });
});

describe('saved model data', () => {
  const d = data as ShiftData;

  it('has 18 shifts with percentiles that never fall as marks rise', () => {
    expect(d.shifts).toHaveLength(18);
    for (const s of d.shifts) {
      expect(s.rows[0].marks).toBe(0);
      expect(s.rows[s.rows.length - 1].marks).toBe(300);
      for (let i = 1; i < s.rows.length; i++) {
        expect(s.rows[i].percentile).toBeGreaterThanOrEqual(s.rows[i - 1].percentile);
      }
    }
  });

  it('finds an easiest and a toughest shift for 99 percentile', () => {
    const { easiest, toughest } = easiestAndToughest(d, 99);
    expect(easiest.marks).toBeGreaterThanOrEqual(toughest.marks);
  });

  it('summarises the marks needed across shifts', () => {
    const s = marksSpread(d, 99);
    expect(s).toEqual({ fewest: 156, middle: 172, most: 187 }); // the figures quoted in the guide's FAQ
    expect(buildSummaryMarkdown(d)).toContain('| 99 | 172 | 156 to 187 | 15,385 |');
  });

  it('keeps the 2027 section of the guide in step with the data', () => {
    const guide = readFileSync('src/content/guides/jee-main-marks-vs-percentile.md', 'utf8').replace(/\r\n/g, '\n');
    expect(guide).toContain(buildExamDayMarkdown(d));
    const s = percentileSpread(d, 150);
    expect([s.lowest, s.middle, s.highest].map((x) => x.toFixed(2))).toEqual(['96.80', '98.01', '98.82']); // quoted in the text and FAQ
  });

  it('builds markdown with one heading per shift', () => {
    const md = buildShiftMarkdown(d);
    expect(md.match(/^### \d+ \w+ 2026 Shift [12]: marks vs percentile$/gm)).toHaveLength(18);
    expect(md).toContain('Model estimate, not an NTA figure.');
    expect(buildTopRankMarkdown(d.candidates)).toContain('| 99.45 |');
  });
});
