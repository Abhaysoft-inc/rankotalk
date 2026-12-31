/** Short answers shown on the home page. quickAnswers.test.ts checks every figure against the data and the guides. */
import saved from '../../data/marks-percentile-shifts-2026.json';
import { marksSpread, type ShiftData } from '../marks/shiftTables';

export type QuickAnswer = { q: string; a: string; href: string; link: string };

const data = saved as ShiftData;
const s99 = marksSpread(data, 99);
const middle = (t: number) => marksSpread(data, t).middle;

export const QUICK_ANSWERS: QuickAnswer[] = [
  {
    q: 'How many marks do you need for 99 percentile in JEE Main?',
    a: `About ${s99.middle} out of 300 in a middle-difficulty shift of 2026, and ${s99.fewest} to ${s99.most} depending on the shift. For 98 percentile it was about ${middle(98)} marks, for 95 about ${middle(95)}, and for 90 about ${middle(90)}. These are our model's estimates; NTA does not publish a marks to percentile table.`,
    href: '/guides/jee-main-marks-vs-percentile',
    link: 'Shift wise marks vs percentile tables',
  },
  {
    q: 'What percentile do you need for an NIT?',
    a: 'In 2026, a General candidate from another state needed about 95.78 percentile (rank 64,980) for the last B.Tech seat at any NIT, and about 97.19 percentile (rank 43,239) for Computer Science. In your home state it can be lower or, at a few NITs, higher. The ranks are official JoSAA final-round closing ranks for gender-neutral seats, and we calculated the percentiles from them.',
    href: '/guides/jee-main-percentile-for-nit',
    link: 'Percentile needed for each NIT',
  },
  {
    q: 'What is the JEE Main cutoff for JEE Advanced?',
    a: 'For 2026, NTA set it at 93.4123549 percentile for General, 82.4164528 for GEN-EWS, 80.9232583 for OBC-NCL, 63.9172792 for SC and 52.0174712 for ST. The 2027 cutoff will come with the Session 2 result.',
    href: '/guides/jee-main-cutoff-for-jee-advanced',
    link: 'JEE Main cutoff for 2026 and 2025',
  },
  {
    q: 'What Class 12 marks do you need for NITs through JoSAA?',
    a: 'At least 75% aggregate in Class 12 (65% for SC, ST and PwD), or a place in the top 20 percentile of your board for your category. You also need a valid JEE Main rank.',
    href: '/guides/josaa-eligibility-criteria',
    link: 'JoSAA eligibility and board-wise top 20 percentile marks',
  },
  {
    q: 'When is JEE Main 2027?',
    a: 'Session 1 is on 20, 21, 22, 23, 24 and 28 January 2027. Session 2 is on 2, 3, 4, 5, 6 and 7 April 2027. The dates are from the NTA information bulletin.',
    href: '/guides/jee-main-exam-pattern',
    link: 'JEE Main 2027 dates and exam pattern',
  },
];
