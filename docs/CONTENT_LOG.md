# Content log

A running record of what was added or changed on rankotalk.in, why, and what is still to do. Newest entries first.

**How to add an entry:** one section per day of work. For each change, list the page URL, what changed, the reason (usually a Google Search Console signal), and the sources used. Note which URLs need "Request indexing" in Search Console and Bing. Keep the "Current pages" table and the "To do and refresh" list at the bottom up to date.

Live domain: `https://www.rankotalk.in` (all URLs below are paths on it).

---

## 2026-12-24

**Topic cluster around `/jee-main-percentile-vs-rank`.** Plan, page test and rejected ideas are in `docs/TOPIC_CLUSTERS.md`. Reason: this topic gets most of our clicks and AI impressions, and no page answered "what does my percentile get me?". Search results for those queries are mostly coaching-site estimates that disagree with each other.

**New data:** official JoSAA closing ranks for 2026 (rounds 1 and 5) and 2025 (rounds 1 and 6), in `src/data/josaa-closing-ranks-<year>.json`. B.Tech at NITs, IIITs and GFTIs, without PwD seats. All 7,774 rows of 2026 round 5 were checked against the downloaded page with a second parser: no mismatches.

**New guides**
- `/guides/jee-main-percentile-for-nit`: percentile and closing rank for all 31 NITs (other state, home state), by branch and by category, and 2025 against 2026.
- `/guides/jee-main-percentile-wise-colleges`: what was open at 99.5 to 80 percentile, with IIIT and GFTI tables. Main finding: no general other-state NIT seat below about 95.78 percentile, so "NITs at 90 percentile" means home state seats only.
- `/guides/josaa-round-1-vs-final-round-closing-ranks`: how far closing ranks move (about 15% at NITs in both years), and how often a seat reaches a given rank.

**Updated**
- `/jee-main-percentile-vs-rank`: new section "What percentile do you need for an NIT, IIIT or GFTI?" linking to the three guides.
- `/guides/home-state-vs-other-state-quota`: the example with imaginary numbers is now a table of real 2026 closing ranks, including one NIT where the home state pool was harder.
- `/guides/josaa-choice-filling-strategy`: "closing ranks tend to relax" now has the measured figure.
- Links only (so `updated` was not changed): `/jee-main-college-predictor`, and the marks, NTA score, JEE Advanced cutoff, Freeze/Float/Slide and mock allotment guides.

**Sources:** JoSAA 2026 opening and closing ranks (current page and archive), JoSAA 2026 Business Rules (Clauses 9 to 12 and 19), NTA press release of 20 April 2026.

**Request indexing for:** `/guides/jee-main-percentile-for-nit`, `/guides/jee-main-percentile-wise-colleges`, `/guides/josaa-round-1-vs-final-round-closing-ranks`, `/jee-main-percentile-vs-rank`, `/guides/home-state-vs-other-state-quota`.

---

## 2026-12-21

**Changed**
- **Internal links for unindexed pages.** Search Console "Discovered - currently not indexed" (last update 18 December 2026) lists 10 URLs: `/college-acceptance-rate-calculator`, `/guides/jee-advanced-cutoff`, `/guides/jee-main-admit-card`, `/guides/jee-main-application-form-category-certificate`, `/guides/jee-main-exam-day-guidelines`, `/guides/jee-main-exam-pattern`, `/mbbs-abroad/document-checker`, `/mbbs-abroad/eligibility-checker`, `/mbbs-abroad/university-finder`, `/methodology`. Live checks: all return 200, allow indexing, have correct canonicals and are in the sitemap, so nothing technical blocks them. The five JEE guides were linked mainly from each other, so new links were added from pages that already get impressions: `/jee-main-percentile-vs-rank` (exam pattern, admit card, exam day), `/guides/jee-main-marks-vs-percentile` (the same three), `/guides/josaa-eligibility-criteria` (JEE Advanced cutoff, application form), `/guides/jee-main-cutoff-for-jee-advanced` (JEE Advanced cutoff). Links only, so `updated` dates were not changed.
- **New tool** `/study-abroad/canada-proof-of-funds-calculator`: IRCC living-expense amounts outside Quebec by family size for applications from 1 September 2026 (CAD 23,448 for one person, +6,318 per person above 7), the previous table (1 January 2025 to 31 August 2026, CAD 22,895 for one), plus first-year tuition and travel, minus tuition paid and scholarships, in CAD and rupees. Quebec sends users to the Quebec government page. Reason: second page of `docs/STUDY_ABROAD_CONTENT_PLAN.md`. Source: IRCC proof of financial support page (page date 2026-08-28, read 2026-12-21). IRCC says amounts are updated each year.
- **New tool** `/study-abroad/germany-blocked-account-calculator`: how much a student must block for a German visa (€992 a month, €11,904 a year), with purposes €1,091 for university applicants and non-preparatory language courses, a scholarship field, provider fees, exchange rate, margin and bank charges, and the BAföG formula 475 + 380 + 102 + 35. Reason: first page of `docs/STUDY_ABROAD_CONTENT_PLAN.md`, aimed at loan affiliate traffic. Sources: Make it in Germany overview PDF (as of January 2026), BAföG §13 and §13a and Residence Act §2(3) and §16b on gesetze-im-internet.de (read 2026-12-21), Federal Foreign Office blocked account page. TCS left out on purpose: secondary sources disagree on the 2026 rates. Linked from the nav (new "Study abroad" group), footer, home page, About page and llms.txt.
- All pages (`src/layouts/Base.astro`): added Google Analytics 4 (`G-BP3S8W1L5D`) and the Monetag verification meta tag.
- `/privacy`: now describes Google Analytics, Microsoft Clarity and Agent Analytics, lists the analytics cookies, and explains that predictor inputs in the page address can reach analytics tools. Reason: the old text said the site set no tracking cookies. Sources: the site's own code, and the Google Analytics and Microsoft Clarity cookie documentation.
- `/guides/jee-main-marks-vs-percentile` and `/guides/josaa-eligibility-criteria`: one Adsterra Native Banner (4:1) each, through `<div data-ad-slot></div>` in the Markdown and `src/components/AdScript.astro`. Placement is based on Clarity data for 21 November to 21 December 2026: the marks guide had the most sessions (75) and the eligibility guide the most of the other guides (25). On phones, 31 of 45 views of the marks guide scrolled at least 20% down the page. The ads sit after the main marks table and after the 75% rule and five-subject sections. Watch the rankings of both pages, and remove the slot if they drop.
- `/privacy`: new Advertising section covering Adsterra.
- Later the same day: removed the Adsterra ads from both guides, along with `AdScript.astro`, its styles and the privacy Advertising section. Reason: trying affiliate links instead.
- All pages: removed the Monetag verification meta tag. The AdSense tag stays.

**Request indexing for:** `/study-abroad/germany-blocked-account-calculator`, `/study-abroad/canada-proof-of-funds-calculator`, `/`.

---

## 2026-12-13

**Search Console review (7 days, 4 to 10 December 2026)**
- First clicks. All 17 clicks came from **shift-wise marks vs percentile** searches, for example "jee mains 2026 shift wise marks vs percentile" (2 clicks) and "marks vs percentile jee mains 2026" (2 clicks, 42 impressions).
- Highest impressions without clicks: "josaa undertaking form" (58), "obc cutoff for jee mains 2025" (25), "josaa counselling" (24), "how josaa counselling works" (17), "josaa counselling documents required" (14), "josaa fees" / "josaa counselling fee(s)" (11 to 13 each).
- Many one-word or chat-style queries ("csab?", "for iit?", "is this real", "mai up board se hu", "kitna number lana padega"). These are follow-up questions in Google's AI Mode or AI Overview conversations in which our pages were shown. They are grouped by intent in "AI follow-up intents" below.

**Search Console "Generative AI features" report (same 7 days): 23 clicks, 4,380 impressions**

| Page | Clicks | Impressions |
| --- | --- | --- |
| /guides/jee-main-marks-vs-percentile | 8 | 1,699 |
| /guides/josaa-eligibility-criteria | 9 | 1,633 |
| /guides/jee-main-cutoff-for-jee-advanced | 3 | 219 |
| /guides/josaa-counselling-process | 1 | 165 |
| /guides/josaa-seat-acceptance-fee-and-refund | 0 | 156 |
| /guides/josaa-category-certificate-formats | 0 | 126 |
| /jee-main-percentile-vs-rank | 1 | 101 |
| /guides/documents-required-for-josaa-reporting | 0 | 90 |

- Two guides get about 76% of AI impressions. The eligibility guide is probably cited for its board-wise top 20 percentile table and the 75% aggregate answer.
- The tool page `/jee-main-percentile-vs-rank` gets far fewer AI impressions (101) than the guide on the same topic (1,699). AI answers cite text and tables, not interactive tools.
- Five URLs still show as `https://rankotalk.in/...` (no www): Google still sees the old canonicals.

**Changed**
- Created this log (`docs/CONTENT_LOG.md`) and added a rule to `.claude/CLAUDE.md` to keep it updated.
- Confirmed the www fix is live: canonicals and the sitemap now use `https://www.rankotalk.in`.
- `/jee-main-percentile-vs-rank`: the percentile and rank calculator now always uses NTA's 2026 count of 15,38,468 candidates. The editable "Candidates who appeared" field was removed and replaced by a note; the FAQ was reworded to match.
- Re-applied the `scripts/indexnow.mjs` fix that loads `SITE_URL` from `.env` (the 2026-11-22 change had never been committed). Submitted 37 URLs to IndexNow (HTTP 200).

**New guides** (sources: JEE Main 2027 information bulletin, Chapters 5 to 10; NTA advisory for 2026 Session 2, 31 March 2026)
- `/guides/jee-main-admit-card`: 2027 admit card and city slip dates for both sessions, how to download, what to check, rules.
- `/guides/jee-main-exam-day-guidelines`: timings (entry 7:00 to 8:30 am, gate closes 30 minutes before), documents and accepted photo IDs, allowed and banned items, rules in the hall, unfair means. Where the 2026 advisory and the 2027 bulletin differ (water bottles), the 2027 bulletin is followed.

**Updated (aimed at the AI follow-up intents above)**
- `/guides/jee-main-marks-vs-percentile`: per-shift tables generated from the model API. They show marks needed for 99.5/99/98/97/95/90 percentile for each of 18 shifts, plus a marks vs percentile and rank table for each shift, with anchors such as `#6-april-2026-shift-1-marks-vs-percentile`. Added a 99 to 100 percentile rank table (formula), a "where these numbers come from" box (official vs model vs calculated), a note comparing the model with NTA's 165 to 196 figures, an "easiest shift" FAQ and a Hindi FAQ. Data in `src/data/marks-percentile-shifts-2026.json`, refreshed with `node scripts/fetch-shift-tables.mjs` then `node scripts/write-shift-tables.mjs` (logic and tests in `src/components/marks/shiftTables.ts`).
- `/guides/josaa-eligibility-criteria`: the top 20 percentile table now lists all 26 boards with 2026 figures (from CSAB's official list, checked against the PDF page images), a GEN-as-% column, the 24 boards marked "not received", a "how to check your board's cut-off" section, and FAQs for UP Board, Maharashtra HSC, "what does top 20 percentile mean" and a Hindi answer on 75% aggregate.
- `/guides/jee-main-cutoff-for-jee-advanced`: new section with OBC, EWS, SC and ST cutoffs for 2025 and 2026 (for "obc cutoff for jee mains 2025").
- `/guides/josaa-undertaking-form`, `/guides/josaa-category-certificate-formats`, `/guides/documents-required-for-josaa-reporting`: direct links to the official JoSAA 2026 PDF forms near the top (each link checked live).
- `/guides/josaa-seat-acceptance-fee-and-refund`: "how much money will I get back" quick answer and FAQ (₹23,000 of ₹30,000, or ₹8,000 of ₹15,000, on withdrawal).
- `/guides/jee-main-application-form-category-certificate`: Hindi FAQ "श्रेणी प्रमाण पत्र क्या होता है?".
- Links to the two new guides from the exam pattern and answer key guides.

**Request indexing for:** `/guides/jee-main-admit-card`, `/guides/jee-main-exam-day-guidelines`, `/guides/jee-main-marks-vs-percentile`, `/guides/josaa-eligibility-criteria`, `/guides/jee-main-cutoff-for-jee-advanced`, `/guides/josaa-undertaking-form`, `/guides/josaa-category-certificate-formats`, `/guides/josaa-seat-acceptance-fee-and-refund`.

**AI follow-up intents found in the queries (for planning)**

| Intent | Example follow-ups | What would answer it |
| --- | --- | --- |
| A specific shift | "2 april shift 1", "6 april shift 1", "23 jan shift 1", "april 8 shift 2", "easy shift", "tough shift", "hard vs easy" | Shift-by-shift marks vs percentile tables |
| Marks for a target percentile | "marks for 99 percentile", "for 98 percentile", "97.5", "how many marks out of 300" | Marks needed for 90/95/97/98/99/99.5 percentile, by shift |
| Rank for an exact percentile | "99.45 percentile rank", "99.93", "99.92", "99.12", "99.88" | A fine-grained 99 to 100 percentile rank table |
| Board-specific top 20 percentile | "cbse", "up board", "maharashtra hsc", "karnataka board", "isc", "rbse", "telangana ipe" | All boards from CSAB's 2026 list, not only 13 |
| Category | "for obc", "obc mein", "gen ews", "cutoff for st", "2026 obc" | Category-wise views of cutoffs |
| Admission goal | "for iit?", "for nit?", "iiit ke liye", "and for cse" | Links to the two predictors and the JoSAA rank archive |
| Trust | "is this real", "is this accurate", "give me exact data", "i need real data" | Clear "official" vs "model estimate" labels and a method note next to each table |
| Hindi / Hinglish | "kitna number lana padega", "jee mains me kitne number chahiye", "श्रेणी प्रमाण पत्र क्या होता है" | Short Hindi answers in the FAQs of the marks and category pages |
| JoSAA follow-ups | "how much money will i get back", "csab?", "upload signed undertaking", "caste validity" | Already answered in the fee, CSAB and undertaking guides; check they answer first |

---

## 2026-12-12 (your commit 05c4911)
- Added Agent Analytics middleware (`middleware.js`) and its env variables in `.env.example`, plus a hook in `src/layouts/Base.astro`.

## 2026-12-02 (your commits 462fc44, 9fde981, aed8ac0)

**New pages**
- `/guides/jee-main-marks-vs-percentile`: "JEE Main Marks vs Percentile & Rank (2026 Shift Data)". NTA's 2026 shift spread figures, plus the 18-shift model table and rank benchmarks.
- `/guides/jee-advanced-cutoff`: "JEE Advanced Cutoff 2026 & 2025: Marks & Percentage".
- `/college-acceptance-rate-calculator`: "College Acceptance Rate & Yield Calculator". The acceptance rate calculator moved here from the admissions calculator page.

**Updated**
- Retitled several guides to include "2026" (see "Current pages").
- More content in the CSAB, Home State, JEE Main cutoff, category certificate, process, eligibility, fee, undertaking and NTA score guides.
- `src/lib/schema.ts`, `SEO.astro`, `Base.astro`, `Footer.astro`, `config.ts`, home page and `llms.txt`: links and schema for the new pages.
- Added Microsoft Clarity to `Base.astro`.

## 2026-11-27 (your commit b86e070)
- Added `public/ads.txt` for AdSense.

## 2026-11-22

**Domain**
- Chose `https://www.rankotalk.in` as the canonical domain (the `www` URLs were already indexed). Updated the `astro.config.mjs` fallback, `.env`, `.env.example`, `CLAUDE.md` and `LAUNCH_CHECKLIST.md`. `SITE_URL` must also be set in Vercel.
- `scripts/indexnow.mjs` now reads `SITE_URL` from `.env`. Submitted 32 URLs (HTTP 202).

**New guides** (sources: JEE Main 2027 information bulletin; NTA result press releases of April 2025 and 20 April 2026; NTA answer key notice of 11 April 2026)
- `/guides/jee-main-cutoff-for-jee-advanced`: official category-wise cutoffs for 2026 and 2025 and the top 2,50,000 rule. 2024 was left out because NTA's site no longer hosts it.
- `/guides/jee-main-exam-pattern`: 2027 dates for both sessions, timings, the Paper 1/2A/2B pattern, marking, fees and eligibility.
- `/guides/jee-main-application-form-category-certificate`: the "valid category certificate" question from the application form, issuing authorities, upload sizes and the correction window.
- `/guides/jee-main-answer-key-challenge`: score formula, the 7-step challenge process, the ₹200 fee and the 2026 window.

**Updated**
- `/college-admissions-calculator`: acceptance rate section and calculator (Common Data Set C1), a "how to calculate your chances" section, and 4 FAQs.
- Fee guide retitled for "josaa counselling fee" searches; CSAB guide retitled for "csab counselling fees"; documents guide retitled with "2026".
- `/jee-main-percentile-vs-rank`: marks vs percentile table (10 to 300 marks) from the model API, saved in `src/data/marks-percentile-2026.json` by `scripts/fetch-marks-table.mjs`; FAQs for 40 marks and 15 percentile.
- Eligibility guide: "what does 75% aggregate mean" (375 out of 500; 325 for SC, ST and PwD).
- More links to the documents guide from 4 guides. The guides index is now titled "JEE Main and JoSAA Counselling Guides".

## 2026-11-18

**New guides** (source: JoSAA 2026 business rules, FAQs and certificate formats; CSAB Special Rounds 2026 brochure; JEE Main 2027 bulletin; NTA 2026 result press release)
- `/guides/josaa-freeze-float-slide`
- `/guides/josaa-mock-allotment-and-rounds`
- `/guides/josaa-eligibility-criteria` (including CSAB's 2026 top 20 percentile cut-offs for 13 boards)
- `/guides/josaa-seat-acceptance-fee-and-refund`
- `/guides/csab-special-rounds`
- `/guides/josaa-category-certificate-formats`
- `/guides/nta-score-vs-percentile`

**Rewritten against the 2026 rules**
- `/guides/documents-required-for-josaa-reporting`, `/guides/josaa-undertaking-form`, `/guides/josaa-counselling-process` (the 2026 count of five rounds, not six).

**Updated**
- `/jee-main-percentile-vs-rank`: marks predictor island using the Hugging Face model API (`src/components/marks/`), rank-to-percentile tables using NTA's 2026 candidate count (15,38,468), retitled "JEE Main Marks vs Percentile vs Rank Calculator".
- `/jee-advanced-college-predictor`: "IIT" in the title and H1; removed a claimed data source, unsourced CSE cutoffs and an invented figure; corrected the IIT generation list.
- Guide template: FAQ front matter, which adds FAQPage schema.
- AdSense meta tag in `Base.astro`.

## Before 2026-11-18 (from git history)
- 2026-10-31: launch. JEE Main predictor, percentile vs rank calculator, college admissions calculator, MBBS abroad tools, first four JoSAA guides.
- 2026-11-09: JEE Advanced predictor; JoSAA documents and undertaking guides.
- 2026-11-10: domain moved from `rankotalk.vercel.app` to `rankotalk.in`.

---

## Current pages

### Guides (`/guides/...`)

| Slug | Title | Last content change |
| --- | --- | --- |
| josaa-counselling-process | JoSAA Counselling Process 2026: Steps, Fees & Rounds | 2026-12-02 |
| josaa-choice-filling-strategy | JoSAA Choice Filling Strategy: How to Order Your List | 2026-12-24 |
| home-state-vs-other-state-quota | Home State vs Other State Quota in JoSAA Explained | 2026-12-24 |
| documents-required-for-josaa-reporting | JoSAA Documents Required 2026: Counselling & Reporting | 2026-12-13 |
| josaa-undertaking-form | JoSAA Undertaking Form 2026: Download, Format & Upload | 2026-12-13 |
| josaa-freeze-float-slide | Freeze, Float and Slide in JoSAA: Meaning and Rules | 2026-11-22 |
| josaa-mock-allotment-and-rounds | JoSAA Mock Allotment and Rounds Explained | 2026-11-22 |
| josaa-eligibility-criteria | JoSAA Eligibility Criteria 2026: 75% & Top 20 Percentile | 2026-12-13 |
| josaa-seat-acceptance-fee-and-refund | JoSAA Counselling Fee 2026: Seat Acceptance & Refund | 2026-12-13 |
| csab-special-rounds | CSAB Special Rounds: Counselling Fees, Eligibility, Process | 2026-12-02 |
| josaa-category-certificate-formats | JoSAA Category Certificate Formats 2026: OBC, EWS, SC/ST | 2026-12-13 |
| nta-score-vs-percentile | NTA Score vs Percentile: How JEE Main Scores Are Calculated | 2026-12-02 |
| jee-main-cutoff-for-jee-advanced | JEE Main Cutoff 2026 & 2025: Category-Wise Percentile | 2026-12-13 |
| jee-main-exam-pattern | JEE Main 2027 Exam Pattern, Marking Scheme and Dates | 2026-12-13 |
| jee-main-application-form-category-certificate | JEE Main Application Form: Category Certificate Fields | 2026-12-13 |
| jee-main-answer-key-challenge | JEE Main Answer Key Challenge and Score Calculation | 2026-12-13 |
| jee-advanced-cutoff | JEE Advanced Cutoff 2026 & 2025: Marks & Percentage | 2026-12-02 |
| jee-main-marks-vs-percentile | JEE Main Marks vs Percentile & Rank (2026 Shift Data) | 2026-12-13 |
| jee-main-admit-card | JEE Main 2027 Admit Card and City Intimation Slip | 2026-12-13 |
| jee-main-exam-day-guidelines | JEE Main Exam Day Guidelines: Documents, Timings, Rules | 2026-12-13 |
| jee-main-percentile-for-nit | JEE Main Percentile Required for NIT: 2026 Closing Ranks | 2026-12-24 |
| jee-main-percentile-wise-colleges | JEE Main Percentile-Wise Colleges: 80, 90, 95, 99 (2026) | 2026-12-24 |
| josaa-round-1-vs-final-round-closing-ranks | JoSAA Round 1 vs Final Round: How Much Cutoffs Change | 2026-12-24 |

### Tools
`/study-abroad/germany-blocked-account-calculator` (added 2026-12-21; recheck the BAföG rates every month). `/study-abroad/canada-proof-of-funds-calculator` (added 2026-12-21; recheck the IRCC table every month, it changes yearly). `/jee-main-college-predictor` (placeholder data), `/jee-advanced-college-predictor` (placeholder data), `/jee-main-percentile-vs-rank` (live model API), `/college-admissions-calculator`, `/college-acceptance-rate-calculator`, and the 5 MBBS abroad tools under `/mbbs-abroad/`.

---

## To do and refresh

- [x] `SITE_URL=https://www.rankotalk.in` set in Vercel; live canonicals checked on 2026-12-13.
- [ ] By about 20 January 2027: add the 2027 Session 1 answer key dates and challenge window to `/guides/jee-main-answer-key-challenge` on the day NTA posts the notice.
- [ ] After the 2027 Session 1 result: retrain the model on 2027 data, then run `node scripts/fetch-shift-tables.mjs` and `node scripts/write-shift-tables.mjs`, and add 2027 tables to the marks guide.
- [ ] Session 2 application (5 January to 3 February 2027): refresh the application form guide.
- [ ] Connect real JoSAA closing-rank data to both predictors. For the JEE Main predictor the official data is now in `src/data/josaa-closing-ranks-2026.json`. It still needs mapping to `CutoffRow`, which has no quota or gender field.
- [ ] After the final round of JoSAA 2027 (July): fetch the new ranks (`docs/DATA_SOURCES.md` section 3), rebuild the tables, and rewrite the text of the three closing-rank guides. `closingRanks.test.ts` fails if the text and data disagree.
- [ ] Late January to February 2027: check the three new guides in Search Console (see `docs/TOPIC_CLUSTERS.md`).
- [ ] Model API is missing the 8 April 2026 afternoon shift. If it is added, update the coverage text on `/jee-main-percentile-vs-rank` and the marks guide.
- [ ] After the JEE Main 2027 Session 1 result (February 2027): new candidate count, model retrain, `node scripts/fetch-marks-table.mjs`.
- [ ] After the Session 2 result (April 2027): 2027 cutoff tables in the two cutoff guides; answer key windows in the answer key guide.
- [ ] Before JoSAA 2027 (June): replace 2026 dates, fees and cut-offs in the JoSAA guides with the 2027 business rules.
- [ ] Every month: check BAföG §13 and §13a and the Make it in Germany overview for a new blocked account amount, and update `src/components/studyabroad/blocked.ts`.
- [ ] Every month: check the IRCC proof of financial support page for a new table, and update `src/components/studyabroad/canada.ts`.
- [ ] Backlinks: Quora, Reddit and education sites (5 to 10 genuine links).
