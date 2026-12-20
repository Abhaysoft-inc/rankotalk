export const SITE = {
  name: 'RankOtalk',
  tagline: 'Free college counselling tools for JEE Main students',
  locale: 'en-IN',
  // Shown in titles; change once per counselling season.
  examYear: 2026,
  // Shown as the "last updated" date on the hub page.
  hubUpdated: '2026-10-31',
  // Confirm before launch (see docs/LAUNCH_CHECKLIST.md).
  email: 'contact@rankotalk.in',
  authorName: 'Abhay Vishwakarma',} as const;

export const OFFICIAL = {
  josaa: 'https://josaa.nic.in',
  jeeMain: 'https://jeemain.nta.nic.in',
  jeeAdv: 'https://jeeadv.ac.in',
  csab: 'https://csab.nic.in',
} as const;

export type NavLink = { href: string; label: string };
export type NavMenu = { label: string; groups: { label: string; links: NavLink[] }[] };

// Every MBBS abroad tool, in the order a student needs them. Feeds the nav, the /mbbs-abroad hub and the footer.
export const MBBS_TOOLS: (NavLink & { description: string })[] = [
  {
    href: '/mbbs-abroad/eligibility-checker',
    label: 'Eligibility Checker',
    description: 'Check if you can study MBBS abroad (age, Class 12, NEET) and if your degree will let you practise in India.',
  },
  {
    href: '/mbbs-abroad/university-finder',
    label: 'University Finder',
    description: 'Check the universities you are considering against NMC’s FMGL 2021 rules and your budget.',
  },
  {
    href: '/mbbs-abroad/cost-calculator',
    label: 'Total Cost Calculator',
    description: 'Work out the real cost of the whole course in rupees, including living, travel, fee rises and currency changes.',
  },
  {
    href: '/mbbs-abroad/loans-and-scholarships',
    label: 'Loans and Scholarships',
    description: 'Calculate the EMI and the true cost of an education loan, including interest during study, and see where scholarships exist.',
  },
  {
    href: '/mbbs-abroad/document-checker',
    label: 'Document and Visa Checklist',
    description: 'Tick off every document from passport to visa, plus the records NMC rules need when you return to India.',
  },
];

// Study abroad tools for all courses. Feeds the nav, the footer, the home page and llms.txt.
export const STUDY_ABROAD_TOOLS: (NavLink & { description: string })[] = [
  {
    href: '/study-abroad/germany-blocked-account-calculator',
    label: 'Germany Blocked Account Calculator',
    description: 'How much to put in a German blocked account for a student visa (€992 a month in 2026), in euros and rupees, with fees.',
  },
  {
    href: '/study-abroad/canada-proof-of-funds-calculator',
    label: 'Canada Proof of Funds Calculator',
    description: 'Funds to show for a Canada study permit outside Quebec: IRCC living expenses by family size (CAD 23,448 for one person from 1 September 2026), plus tuition and travel, in CAD and rupees.',
  },
];

// Top-level items stay few; tools live in the dropdown, grouped by audience.
export const NAV: (NavLink | NavMenu)[] = [
  {
    label: 'Tools',
    groups: [
      {
        label: 'JEE & JoSAA',
        links: [
          { href: '/jee-main-college-predictor', label: 'JEE Main College Predictor' },
          { href: '/jee-advanced-college-predictor', label: 'JEE Advanced (IIT) Predictor' },
          { href: '/jee-main-percentile-vs-rank', label: 'Percentile vs Rank Calculator' },
        ],
      },
      {
        label: 'MBBS abroad',
        links: [
          { href: '/mbbs-abroad', label: 'All MBBS abroad tools' },
          ...MBBS_TOOLS.map(({ href, label }) => ({ href, label })),
        ],
      },
      {
        label: 'Study abroad',
        links: STUDY_ABROAD_TOOLS.map(({ href, label }) => ({ href, label })),
      },
      {
        label: 'US colleges',
        links: [
          { href: '/college-admissions-calculator', label: 'College Chance Calculator' },
          { href: '/college-acceptance-rate-calculator', label: 'Acceptance Rate Calculator' },
        ],
      },
    ],
  },
  { href: '/guides', label: 'Guides' },
  { href: '/about', label: 'About' },
];
