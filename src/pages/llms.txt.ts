import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, MBBS_TOOLS, STUDY_ABROAD_TOOLS } from '../config';

// A plain-text map of the site for AI assistants and other agents (see llmstxt.org).
export const GET: APIRoute = async ({ site }) => {
  const abs = (path: string) => new URL(path, site).href;
  const guides = (await getCollection('guides')).sort((a, b) => a.data.order - b.data.order);

  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.name} is an independent, free website for JEE Main students in India. It offers a college predictor for NITs, IIITs and GFTIs, a percentile to rank calculator, a college admissions calculator for US colleges, an MBBS abroad university finder based on NMC rules, and plain-language guides to JoSAA counselling, CSAB special rounds and JEE Main NTA scores. No login is needed.`,
    '',
    'Notes for readers and tools:',
    '- Predictions are estimates based on past closing ranks. They are not official allotments.',
    '- The site is not affiliated with JoSAA, NTA or CSAB. Official dates, fees and rules are on josaa.nic.in, jeemain.nta.nic.in and csab.nic.in.',
    '- The JEE Main predictor covers NITs, IIITs and GFTIs. IITs admit through JEE Advanced rank and have their own predictor page.',
    '',
    '## Tools',
    `- [JEE Main College Predictor](${abs('/jee-main-college-predictor')}): enter rank, category, gender and home state to see Safe, Moderate and Reach options at NITs, IIITs and GFTIs, based on official JoSAA 2026 final-round closing ranks.`,
    `- [JEE Main Marks vs Percentile vs Rank Calculator](${abs('/jee-main-percentile-vs-rank')}): estimate the percentile and rank for given marks and exam shift with a shift-wise model of JEE Main 2026 results, or convert an NTA percentile to an approximate rank and back, with the formula and tables based on NTA's 2026 candidate count.`,
    `- [JEE Advanced (IIT) College Predictor](${abs('/jee-advanced-college-predictor')}): enter a JEE Advanced rank, category and gender to see Safe, Moderate and Reach options at the 23 IITs, based on official JoSAA 2026 final-round closing ranks. Lists the 2026 CSE closing rank at every IIT.`,
    `- [College Chance & Admissions Calculator](${abs('/college-admissions-calculator')}): for US college applicants. Compares SAT or ACT, GPA and each college's acceptance rate and middle 50% score range to sort colleges into Reach, Target and Likely, with the rules and the official 2018 ACT/SAT concordance table shown on the page.`,
    `- [College Acceptance Rate & Yield Calculator](${abs('/college-acceptance-rate-calculator')}): calculate any college's acceptance rate, admit ratio, and yield rate from Common Data Set Section C1 or IPEDS numbers.`,
    '',
    '## MBBS abroad (for Indian students)',
    `- [MBBS abroad tools](${abs('/mbbs-abroad')}): overview of the NMC rules for foreign medical degrees and all MBBS abroad tools. NMC publishes no list of approved foreign universities; courses must meet the Foreign Medical Graduate Licentiate Regulations, 2021.`,
    ...MBBS_TOOLS.map((t) => `- [MBBS Abroad ${t.label}](${abs(t.href)}): ${t.description}`),
    '',
    '## Study abroad (all courses)',
    ...STUDY_ABROAD_TOOLS.map((t) => `- [${t.label}](${abs(t.href)}): ${t.description}`),
    '',
    '## Guides',
    ...guides.map((g) => `- [${g.data.title}](${abs(`/guides/${g.id}`)}): ${g.data.description}`),
    '',
    '## About the site',
    `- [About](${abs('/about')}): who we are and what we believe.`,
    `- [Methodology](${abs('/methodology')}): how the predictor turns a rank into Safe, Moderate and Reach options, and its limits.`,
    `- [Contact](${abs('/contact')}): report a mistake or send a suggestion.`,
    `- [Privacy](${abs('/privacy')}): how we handle information.`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
