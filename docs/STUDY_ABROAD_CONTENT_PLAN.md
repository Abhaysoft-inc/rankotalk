# Study abroad content plan

Research done on 2026-12-21. Goal: pages about studying abroad (all courses, not only MBBS) that can rank and earn through loan and test prep affiliate links.

## 1. Is it worth it?

Yes, with limits.

- **Why it can pay:** students borrow to study abroad. GradRight pays ₹5,000 to ₹15,000 for each loan it pays out. One loan earns more than thousands of ad views. Test prep affiliates such as Magoosh pay about 10%.
- **Why it is hard:** Leverage Edu, Yocket, Leap Scholar, Shiksha, Collegedunia, upGrad Abroad, IDP and Careers360 already write about every broad topic ("study in Canada", "MS in USA"). A new site will not outrank them on those.
- **Proof from our own data:** in the 30 days to 21 December 2026 (Clarity), the MBBS abroad pages had **6 sessions**, while one JEE guide had 75. Our study abroad pages do not rank yet. Our JEE pages rank because they give official numbers and tables that answer one exact question.
- **So:** copy what works for JEE. Build pages that answer one exact question with an official number, a calculator, or a dated status tracker. Skip broad country guides.

## 2. Where we can win

| Type of page | Why it can rank | Example |
| --- | --- | --- |
| Calculators based on an official amount | People search the exact amount, and the amount changes, so pages go out of date and fresh ones win | Proof of funds for Germany, Canada, UK |
| Dated "what is in force now" trackers | Rules change monthly, and many blogs contradict each other | US F-1 duration of status rule, H-1B fee |
| Official data tables | Few sites extract the official file properly | FMGE pass rate by country and university (NBEMS) |
| Myth answers with a clear rule | High-intent question, often answered wrongly | "MBBS abroad without NEET" |

## 3. Topics, in order

Priority A = build first. Each row names the official source. **Every figure in the "found" column comes from secondary sources and must be checked on the official page before it is published.**

### Money and visas (all courses), aimed at loan affiliates

| Priority | Page (working URL) | Target searches | Official source | Found (verify first) | Affiliate fit |
| --- | --- | --- | --- | --- | --- |
| A | `/study-abroad/germany-blocked-account-calculator` | germany blocked account amount, sperrkonto amount 2027 | German Federal Foreign Office (auswaertiges-amt.de/en/sperrkonto/388600) | €992 a month for students (€11,904 a year). No official 2027 change seen | Loans, blocked account providers |
| A | `/study-abroad/canada-proof-of-funds-calculator` | canada study permit proof of funds 2026, gic amount | IRCC proof of financial support page (canada.ca) | CAD 23,448 for one person outside Quebec, for applications from 1 Sept 2026 (was 22,895). Quebec differs | Loans |
| A | `/study-abroad/uk-student-visa-funds-calculator` | uk student visa bank balance, maintenance funds london | UKVI Student visa guidance (gov.uk) | Not researched yet | Loans |
| A | `/study-abroad/education-loan-calculator` (extend the existing MBBS loan tool to all courses, or link to it) | education loan emi for abroad studies, collateral free education loan | RBI and bank scheme pages; GradRight's own page for partner terms | — | GradRight (confirm it covers each course and country) |
| B | `/study-abroad/us-f1-visa-rules-2027` (dated tracker) | f1 visa new rules, duration of status rule, opt fee | Federal Register (DHS rule 91 FR 44976, 17 July 2026), USCIS, US Embassy India | Reports conflict on whether the rule was postponed by a court. H-1B $100,000 fee reported blocked by courts. OPT fee only proposed | Test prep, loans |
| B | `/study-abroad/us-student-visa-fees` | sevis fee, us visa fee india | travel.state.gov, ICE SEVP | — | — |
| B | `/study-abroad/cost-of-studying-abroad-calculator` (all countries) | cost of studying in germany / canada / uk for indian students | The amounts above plus the user's own tuition and rent | — | Loans |

### Admission tools (all courses)

| Priority | Page | Target searches | Source | Note |
| --- | --- | --- | --- | --- |
| B | `/study-abroad/percentage-to-gpa-calculator` | percentage to gpa, cgpa to gpa 4.0 | No official formula. WES and each university use their own method | Yocket and Leap already rank. Our angle: show the common formulas side by side and say clearly that only the university's or WES's evaluation counts |
| C | `/study-abroad/ielts-vs-toefl-vs-pte-score-converter` | ielts to toefl conversion | ETS and IELTS published comparison tables | Use only the official tables |

### MBBS abroad (extend what we have)

| Priority | Page | Target searches | Official source | Found (verify first) |
| --- | --- | --- | --- | --- |
| A | `/mbbs-abroad/fmge-pass-rate-by-country` | fmge pass percentage country wise 2025 | NBEMS institute-wise FMGE reports (natboard.edu.in/stats). Method in `DATA_SOURCES.md` section 4 | June 2025 overall 18.6%, December 2025 about 23.9% (news reports). Country-wise 2025 report may not be out yet; check NBEMS |
| A | `/mbbs-abroad/nmc-rules-fmgl-2021` | nmc rules for mbbs abroad, fmgl 2021 explained | NMC FMGL Regulations 2021 and NMC FAQ | 54 months of course, 12-month internship at the same institution, English medium. NMC approves no individual university |
| A | `/mbbs-abroad/mbbs-abroad-without-neet` | mbbs abroad without neet, neet marks for mbbs abroad | NMC rules; NTA NEET qualifying percentile | Answer first: a foreign university may admit you, but you need to qualify NEET to practise in India |
| B | `/mbbs-abroad/fmge-vs-next` (dated tracker) | will next replace fmge, fmge 2027 date | NMC notices, NBEMS | NMC eligibility certificate window 7 Dec 2026 to 6 Jan 2027 (NMC notice). No official NExT date seen |
| B | `/mbbs-abroad/nmc-warnings` (dated list) | nmc warning mbbs abroad, blacklisted universities | NMC public notices only | Link each notice. Never label any university "approved" or "blacklisted" ourselves |
| C | Country guides (Russia, Georgia, Kazakhstan, Uzbekistan, Kyrgyzstan, Nepal, Bangladesh) | mbbs in <country> fees | WDOMS, the university's own fee page, the Indian embassy | Only after the FMGE table exists, and only with fees sourced from each university's own page |

## 4. Timing

| When | Who is deciding | Publish before |
| --- | --- | --- |
| January to April 2027 | JEE students (our main traffic) | Keep JEE pages first. Do not let this plan delay the JEE work in `CONTENT_LOG.md` |
| April to July 2027 | Autumn intake students showing funds, getting visas and loans | Money and visa pages (priority A) by **March 2027** |
| June to September 2027 | NEET results, then MBBS abroad admissions | MBBS pages (priority A) by **May 2027** |

## 5. Rules for these pages

- Every amount links to the official page and shows the date we checked it. Calculators show their formula.
- Write "check the official page before you apply" next to anything that changes often.
- Trackers carry a "last checked" date and are re-checked every month.
- Affiliate links use `rel="sponsored"` and a plain disclosure line, and the privacy page gets an affiliate section.
- No agent fee lists, no "NMC approved" labels, no copying competitor text.
- Each page follows the checklist in `.claude/CLAUDE.md` (title length, schema, links from nav, footer, home page and llms.txt). Study abroad tools would need a new `Study abroad` group in the Tools menu.

## 6. Sources used for this research

- German Federal Foreign Office, blocked account: https://www.auswaertiges-amt.de/en/sperrkonto/388600
- IRCC, proof of financial support: https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents/financial-support ; CIC News report: https://www.cicnews.com/2026/08/canada-hikes-funds-needed-by-study-permit-applicants-0879805.html
- NMC FMGL Regulations 2021 (PDF): https://nmc.org.in/storage/cms/rules-regulation-nmc/yFQCJ2Bf9yZU5zBfLCNUFIFG2E3optNdIAQfas9Z.pdf
- NMC eligibility certificate notice: https://nmc.org.in/whats-new/download/1893
- FMGE 2025 results (news): https://news.careers360.com/fmge-result-june-2025-pass-rate-slides-18-pc-failed-29327-foreign-mbbs-graduates-difficulty-overseas-medical-education-quality ; https://medicine.careers360.com/articles/fmge-pass-percentage-country-wise-2025
- US F-1 rule status (secondary, conflicting): https://legalaiinsights.com/regulation-ethics/100000-foreign-student-work-fee-status ; https://inomi.in/2026/09/21/us-f1-visa-changes-2026-duration-of-status-cpt-opt/
- Destination trends: https://www.timeshighereducation.com/news/number-indian-students-travelling-abroad-falls-third-year ; https://www.business-standard.com/immigration/ireland-sees-38-jump-in-indian-student-interest-amid-global-dip-report-126041000290_1.html
- Percentage to GPA tools that rank now: https://yocket.com/tools/percentage-to-gpa-calculator ; https://leapscholar.com/calculators/percentage-to-gpa
- Clarity data: project `rankotalk`, 21 November to 21 December 2026.
