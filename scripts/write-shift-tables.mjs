// Writes the generated shift tables into the marks vs percentile guide, between marker comments.
// Run after  node scripts/fetch-shift-tables.mjs :  node scripts/write-shift-tables.mjs
// Uses Node's built-in TypeScript type stripping (Node 22.18+ / 24) to run src/components/marks/shiftTables.ts.
import { readFile, writeFile } from 'node:fs/promises';
import { buildExamDayMarkdown, buildShiftMarkdown, buildSummaryMarkdown, buildTopRankMarkdown } from '../src/components/marks/shiftTables.ts';

const GUIDE = new URL('../src/content/guides/jee-main-marks-vs-percentile.md', import.meta.url);
const data = JSON.parse(await readFile(new URL('../src/data/marks-percentile-shifts-2026.json', import.meta.url), 'utf8'));

function replaceBlock(text, name, body) {
  const start = `<!-- generated:${name}:start -->`;
  const end = `<!-- generated:${name}:end -->`;
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  if (a === -1 || b === -1 || b < a) throw new Error(`Markers for "${name}" not found in the guide`);
  return `${text.slice(0, a + start.length)}\n\n${body}\n\n${text.slice(b)}`;
}

let guide = await readFile(GUIDE, 'utf8');
guide = replaceBlock(guide, 'marks-summary', buildSummaryMarkdown(data));
guide = replaceBlock(guide, 'exam-day-2027', buildExamDayMarkdown(data));
guide = replaceBlock(guide, 'shift-tables', buildShiftMarkdown(data));
guide = replaceBlock(guide, 'top-ranks', buildTopRankMarkdown(data.candidates));
await writeFile(GUIDE, guide);
console.log('Updated the shift tables in jee-main-marks-vs-percentile.md');
