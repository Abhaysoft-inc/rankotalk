import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// SITE_URL is set in the host's build settings (Vercel) and in .env locally. The fallback is the live domain.
const site = process.env.SITE_URL ?? 'https://www.rankotalk.in';
const CONTENT_UPDATED = '2026-10-31';
// Pages edited after CONTENT_UPDATED. Add a page here when its content changes, so lastmod stays accurate.
const LASTMOD = {
  '/guides/jee-main-percentile-for-nit': '2026-12-24',
  '/guides/jee-main-percentile-wise-colleges': '2026-12-24',
  '/guides/josaa-round-1-vs-final-round-closing-ranks': '2026-12-24',
  '/study-abroad/canada-proof-of-funds-calculator': '2026-12-21',
  '/study-abroad/germany-blocked-account-calculator': '2026-12-21',
  '/methodology': '2026-12-25',
  '/about': '2026-12-21',
  '/privacy': '2026-12-21',
  '/guides/jee-main-admit-card': '2026-12-13',
  '/guides/jee-main-exam-day-guidelines': '2026-12-13',
  '/': '2026-12-31',
  '/college-admissions-calculator': '2026-12-02',
  '/college-acceptance-rate-calculator': '2026-12-02',
  '/jee-main-percentile-vs-rank': '2026-12-24',
  '/jee-main-college-predictor': '2026-12-25',
  '/jee-advanced-college-predictor': '2026-12-25',
  '/guides': '2026-12-31',
  '/guides/josaa-counselling-process': '2026-12-02',
  '/guides/josaa-choice-filling-strategy': '2026-12-24',
  '/guides/home-state-vs-other-state-quota': '2026-12-25',
  '/guides/documents-required-for-josaa-reporting': '2026-12-13',
  '/guides/josaa-undertaking-form': '2026-12-13',
  '/guides/josaa-freeze-float-slide': '2026-11-22',
  '/guides/josaa-mock-allotment-and-rounds': '2026-11-22',
  '/guides/josaa-eligibility-criteria': '2026-12-25',
  '/guides/josaa-seat-acceptance-fee-and-refund': '2026-12-13',
  '/guides/csab-special-rounds': '2026-12-02',
  '/guides/nta-score-vs-percentile': '2026-11-22',
  '/guides/josaa-category-certificate-formats': '2026-12-25',
  '/guides/jee-main-cutoff-for-jee-advanced': '2026-12-13',
  '/guides/jee-main-exam-pattern': '2026-12-13',
  '/guides/jee-main-application-form-category-certificate': '2026-12-13',
  '/guides/jee-main-answer-key-challenge': '2026-12-13',
  '/guides/jee-advanced-cutoff': '2026-12-02',
  '/guides/jee-main-marks-vs-percentile': '2026-12-31',
};

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  // The stylesheet is about 5 KB compressed, so it goes inside each page instead of blocking the first render.
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [
    preact(),
    mdx(),
    // Update CONTENT_UPDATED whenever page content changes. An accurate lastmod helps crawlers; a false one is ignored.
    sitemap({
      filter: (page) => !page.endsWith('/404'),
      serialize: (item) => ({ ...item, lastmod: LASTMOD[new URL(item.url).pathname] ?? CONTENT_UPDATED }),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
