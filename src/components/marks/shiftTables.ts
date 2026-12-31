/**
 * Turns the saved shift-wise model output (src/data/marks-percentile-shifts-2026.json) into the tables shown in the
 * marks vs percentile guide. Pure functions with no imports, so scripts/write-shift-tables.mjs can run this file
 * directly with Node's type stripping.
 */

export type Row = { marks: number; percentile: number; rank: number };
export type Shift = { id: string; rows: Row[] };
export type ShiftData = { fetched: string; step: number; candidates: number; shifts: Shift[] };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHIFT_RE = /^(\d{4})-(\d{2})-(\d{2})_S([12])$/;

/** "2026-04-06_S1" → "6 Apr 2026, Shift 1" */
export function shiftName(id: string): string {
  const m = SHIFT_RE.exec(id);
  if (!m) return id;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, Shift ${m[4]}`;
}

const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Heading for a shift's table: "2026-04-06_S1" → "6 April 2026 Shift 1: marks vs percentile" */
export function shiftHeading(id: string): string {
  const m = SHIFT_RE.exec(id);
  if (!m) return `${id}: marks vs percentile`;
  return `${Number(m[3])} ${FULL_MONTHS[Number(m[2]) - 1]} ${m[1]} Shift ${m[4]}: marks vs percentile`;
}

/** The anchor Astro generates for shiftHeading (github-slugger): "6-april-2026-shift-1-marks-vs-percentile" */
export function shiftSlug(id: string): string {
  return shiftHeading(id)
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/ /g, '-');
}

/** Percentile at given marks, by linear interpolation between the saved rows. */
export function percentileAt(rows: Row[], marks: number): number {
  const sorted = [...rows].sort((a, b) => a.marks - b.marks);
  if (marks <= sorted[0].marks) return sorted[0].percentile;
  const last = sorted[sorted.length - 1];
  if (marks >= last.marks) return last.percentile;
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    if (marks <= b.marks) return a.percentile + ((marks - a.marks) / (b.marks - a.marks)) * (b.percentile - a.percentile);
  }
  return last.percentile;
}

/**
 * Lowest marks (rounded up to a whole mark) at which the model's percentile reaches the target, using linear
 * interpolation between saved rows. Returns null if the target is above the highest saved percentile.
 */
export function marksForPercentile(rows: Row[], target: number): number | null {
  const sorted = [...rows].sort((a, b) => a.marks - b.marks);
  if (sorted[0].percentile >= target) return sorted[0].marks;
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    if (b.percentile >= target) {
      if (b.percentile === a.percentile) return b.marks;
      const exact = a.marks + ((target - a.percentile) / (b.percentile - a.percentile)) * (b.marks - a.marks);
      return Math.ceil(exact - 1e-9);
    }
  }
  return null;
}

/** Approximate rank for a percentile: (100 − p) ÷ 100 × N, at least 1. */
export function rankForPercentile(p: number, candidates: number): number {
  return Math.max(1, Math.round(((100 - p) / 100) * candidates));
}

const fmtInt = (n: number) => n.toLocaleString('en-IN');
const fmtPct = (p: number) => p.toFixed(2);

export const TARGETS = [99.5, 99, 98, 97, 95, 90];
export const TABLE_MARKS = [250, 225, 200, 180, 160, 140, 120, 100, 80, 60, 40];

/** Shift that needs the most and the fewest marks for a target percentile (easiest and toughest shift). */
export function easiestAndToughest(data: ShiftData, target: number) {
  const needed = data.shifts
    .map((s) => ({ id: s.id, marks: marksForPercentile(s.rows, target) }))
    .filter((x): x is { id: string; marks: number } => x.marks !== null);
  needed.sort((a, b) => a.marks - b.marks);
  return { toughest: needed[0], easiest: needed[needed.length - 1] };
}

export const SUMMARY_TARGETS = [99, 98, 97, 96, 95, 90];

/** Fewest, middle (median, rounded to a whole mark) and most marks needed for a percentile across the shifts. */
export function marksSpread(data: ShiftData, target: number) {
  const m = data.shifts
    .map((s) => marksForPercentile(s.rows, target))
    .filter((x): x is number => x !== null)
    .sort((a, b) => a - b);
  const mid = m.length / 2;
  const median = m.length % 2 ? m[Math.floor(mid)] : (m[mid - 1] + m[mid]) / 2;
  return { fewest: m[0], middle: Math.round(median), most: m[m.length - 1] };
}

/** Markdown for the short answer table near the top of the guide. */
export function buildSummaryMarkdown(data: ShiftData): string {
  return [
    '## How many marks for 99, 98, 97, 96, 95 and 90 percentile?',
    '',
    `**In a middle-difficulty shift, you need about ${marksSpread(data, 99).middle} marks out of 300 for 99 percentile, ${marksSpread(data, 98).middle} for 98, ${marksSpread(data, 97).middle} for 97, ${marksSpread(data, 96).middle} for 96, ${marksSpread(data, 95).middle} for 95 and ${marksSpread(data, 90).middle} for 90.** These are estimates from our model of ${data.shifts.length} shifts of 2026, not NTA figures.`,
    '',
    '| Percentile | Marks, middle shift | Marks, toughest to easiest shift | Rank (about) |',
    '| --- | --- | --- | --- |',
    ...SUMMARY_TARGETS.map((t) => {
      const s = marksSpread(data, t);
      return `| ${t} | ${s.middle} | ${s.fewest} to ${s.most} | ${fmtInt(rankForPercentile(t, data.candidates))} |`;
    }),
  ].join('\n');
}

export const EXAM_DAY_MARKS = [220, 200, 180, 160, 150, 140, 130, 120, 110, 100, 90, 80];

/** Lowest, middle (median) and highest percentile for the same marks across the shifts. */
export function percentileSpread(data: ShiftData, marks: number) {
  const p = data.shifts.map((s) => percentileAt(s.rows, marks)).sort((a, b) => a - b);
  const mid = Math.floor(p.length / 2);
  return { lowest: p[0], middle: p.length % 2 ? p[mid] : (p[mid - 1] + p[mid]) / 2, highest: p[p.length - 1] };
}

/** Markdown table for the 2027 section: what the same marks were worth in easy, middle and tough 2026 shifts. */
export function buildExamDayMarkdown(data: ShiftData): string {
  return [
    '| Your marks | If your paper was easy | Middle | If your paper was tough |',
    '| --- | --- | --- | --- |',
    ...EXAM_DAY_MARKS.map((m) => {
      const s = percentileSpread(data, m);
      return `| ${m} | ${fmtPct(s.lowest)} | ${fmtPct(s.middle)} | ${fmtPct(s.highest)} |`;
    }),
  ].join('\n');
}

/** Markdown for the generated section of the marks vs percentile guide. */
export function buildShiftMarkdown(data: ShiftData): string {
  const out: string[] = [];
  const sessions = [
    { label: 'January 2026 (Session 1)', ids: data.shifts.filter((s) => s.id.startsWith('2026-01')) },
    { label: 'April 2026 (Session 2)', ids: data.shifts.filter((s) => s.id.startsWith('2026-04')) },
  ];

  out.push('## Marks needed for 99, 98, 97, 95 and 90 percentile, shift by shift');
  out.push('');
  out.push(
    `**Model estimate, not an NTA figure.** Each cell is the lowest whole number of marks at which our model of that shift reaches the percentile, found by linear interpolation between the model's estimates at every ${data.step} marks. Data saved on ${data.fetched}.`,
  );
  for (const session of sessions) {
    out.push('');
    out.push(`### ${session.label}`);
    out.push('');
    out.push(`| Shift | ${TARGETS.map((t) => `${t} percentile`).join(' | ')} |`);
    out.push(`| --- | ${TARGETS.map(() => '---').join(' | ')} |`);
    for (const s of session.ids) {
      const cells = TARGETS.map((t) => {
        const m = marksForPercentile(s.rows, t);
        return m === null ? 'above 300' : String(m);
      });
      out.push(`| [${shiftName(s.id)}](#${shiftSlug(s.id)}) | ${cells.join(' | ')} |`);
    }
  }

  const e99 = easiestAndToughest(data, 99);
  out.push('');
  out.push(
    `In the model, 99 percentile needed the most marks in the ${shiftName(e99.easiest.id)} paper (${e99.easiest.marks} marks, the easiest shift by this measure) and the fewest in the ${shiftName(e99.toughest.id)} paper (${e99.toughest.marks} marks, the toughest). The 8 April 2026 afternoon shift is not covered by the model.`,
  );

  out.push('');
  out.push('## Marks vs percentile and rank for each shift (2026)');
  out.push('');
  out.push(
    `**Model estimate, not an NTA figure.** Percentile and rank from our model of each shift. Ranks use the ${fmtInt(data.candidates)} candidates NTA reported for 2026. For marks not listed, use the [marks predictor](/jee-main-percentile-vs-rank) and choose your shift.`,
  );
  for (const session of sessions) {
    for (const s of session.ids) {
      out.push('');
      out.push(`### ${shiftHeading(s.id)}`);
      out.push('');
      out.push('| Marks | Percentile | Rank (about) |');
      out.push('| --- | --- | --- |');
      for (const m of TABLE_MARKS) {
        const row = s.rows.find((r) => r.marks === m);
        if (!row) continue;
        out.push(`| ${m} | ${fmtPct(row.percentile)} | ${fmtInt(row.rank)} |`);
      }
    }
  }
  return out.join('\n');
}

/** Markdown for the 99 to 100 percentile rank table (formula only, no model). */
export function buildTopRankMarkdown(candidates: number): string {
  const ps: number[] = [];
  for (let p = 99; p < 99.999; p += 0.05) ps.push(Math.round(p * 100) / 100);
  ps.push(99.99);
  const out = [
    '## Rank for 99 to 100 percentile in JEE Main',
    '',
    `**Calculated, not an NTA figure.** Approximate rank = (100 − percentile) ÷ 100 × ${fmtInt(candidates)}, the number of unique candidates NTA reported for 2026. Your official rank also depends on tie-breaks.`,
    '',
    '| Percentile | Rank (about) |',
    '| --- | --- |',
    ...[...new Set(ps)].map((p) => `| ${p.toFixed(2)} | ${fmtInt(rankForPercentile(p, candidates))} |`),
  ];
  return out.join('\n');
}
