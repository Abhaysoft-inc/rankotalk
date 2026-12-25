# Launch checklist

Nothing should go live until every item in **Gate** is done.

## Gate: before the first deploy

- [x] **Real predictor data (both predictors, done 2026-12-25).** Original note: replace the body of `loadCutoffs()` in `src/components/predictor/data.ts` with your backend call, returning rows in the `CutoffRow` shape (`src/components/predictor/types.ts`). If your rules differ from the simple ones in `predict.ts`, change `predict()` too. Delete `src/data/mock-cutoffs.json` afterwards.
- [x] **Check the results (both predictors, done 2026-12-25; see `docs/CONTENT_LOG.md`).** Compare at least 10 sample ranks across categories against the official JoSAA closing ranks.
- [x] **Update `/methodology`** (done 2026-12-25) so it matches the real data source and year.
- [ ] **Fact-check every page** against the current JoSAA information bulletin and the NTA JEE Main bulletin: the four guides, the hub page, the percentile page, the FAQ answers and the rank-band table. The copy describes the general pattern of recent years. Confirm the quota split, certificate rules, number of rounds and the Freeze/Float/Slide rules.
- [ ] **Authors.** The site says "Written by the RankOtalk editorial team". Add real names and short bios (a named author and reviewer helps E-E-A-T), and update `src/components/AuthorBox.astro`.
- [ ] **Contact email.** `src/config.ts` has `contact@rankotalk.in`. Make sure this mailbox exists. Free options: forwarding at the registrar, Cloudflare Email Routing, or Zoho Mail's free plan.
- [ ] **Domain.** `rankotalk.in` is bought. Follow "Domain move" below. The fallback in `astro.config.mjs` is `https://rankotalk.in`.

## Domain move: rankotalk.vercel.app to rankotalk.in

> **Decision on 2026-11-22: `www.rankotalk.in` is the canonical domain**, because Google had already indexed the `www` URLs.
> `rankotalk.in` and `rankotalk.vercel.app` already redirect to `www`, so the Domains settings in Vercel stay as they are.
> **To do in Vercel:** Project → Settings → Environment Variables → set `SITE_URL=https://www.rankotalk.in` (Production), then redeploy.
> The code fallback in `astro.config.mjs` and `.env.example` already say `https://www.rankotalk.in`. After the deploy, view source on
> any page: `<link rel="canonical">` must start with `https://www.rankotalk.in/`, and `/sitemap-index.xml` must list `www` URLs.
> Wherever the steps below say `rankotalk.in`, use `www.rankotalk.in` (Search Console property, sitemap URL, IndexNow).

Do these in order. All of them are free.

1. **Vercel → Project → Settings → Domains → Add `rankotalk.in`.** Also add `www.rankotalk.in` and make it the primary domain; the bare domain redirects to it (done).
2. **DNS at your registrar:** add exactly the records Vercel shows for the domain. Wait until Vercel shows "Valid Configuration" (minutes to hours).
3. **Vercel → Settings → Environment Variables:** set `SITE_URL=https://rankotalk.in`. Also update `PUBLIC_GOOGLE_SITE_VERIFICATION` if you verify the new property with a meta tag (see step 6). Redeploy.
4. **Redirect the old address.** In Domains, edit `rankotalk.vercel.app` and choose "Redirect to Another Domain" → `rankotalk.in`, permanent. Keep it on for as long as you can; Google suggests at least 180 days.
5. **Check the live site:** every old URL should land on the same path at `rankotalk.in`; "view source" on 3 pages should show `<link rel="canonical">` with `rankotalk.in`; open `/sitemap-index.xml`, `/robots.txt` and `/llms.txt` on the new domain.
6. **Google Search Console:** add a new property for `rankotalk.in`. A Domain property verified with a DNS TXT record needs no code change. Submit `https://rankotalk.in/sitemap-index.xml`, then use URL Inspection → Request indexing on the home page and the main tool pages. Keep the old property to watch the redirects.
   **Change of Address:** Google's site-move guide says to submit a Change of Address when moving from one domain or subdomain to another, which includes `rankotalk.vercel.app` → `rankotalk.in`. In the old `https://rankotalk.vercel.app/` URL-prefix property: Settings → Change of address → pick the `rankotalk.in` property. It only works once the old URLs return a single 301/308 to the same path on `rankotalk.in` (fix the www issue above first).
7. **Bing Webmaster Tools:** add `rankotalk.in` (import from Search Console) and submit the sitemap.
8. **IndexNow:** after the deploy, run `SITE_URL=https://rankotalk.in npm run indexnow`.
9. **Update every link you control:** social profiles, Quora and Reddit answers, and anything you have shared.
10. **Expect a few weeks of movement.** Rankings can dip briefly while Google moves the pages. The favicon and the site name are re-evaluated for the new domain, so "Vercel" should stop appearing in the site name once Google processes the home page.

## Vercel

- [ ] Import the GitHub repo. Framework preset: Astro. Build command `npm run build`, output `dist`.
- [ ] Add `SITE_URL` and `PUBLIC_GOOGLE_SITE_VERIFICATION` (and the optional `PUBLIC_BING_SITE_VERIFICATION`), see `.env.example`. `.env` is not committed, so these must be set in Vercel too. Redeploy after adding them, because they are read at build time.
- [ ] **Turn on Web Analytics:** Project, Analytics tab, Enable. The `<Analytics />` component is already in `src/layouts/Base.astro`; data only appears on Vercel deployments after you enable it.
- [ ] Add the domain, and redirect `www` to the bare domain (or the reverse) in Domains settings.

## After the first deploy

- [ ] Google Search Console: add the property, click Verify (the tag only works once the site is live on that domain), submit `https://<domain>/sitemap-index.xml`, and use URL Inspection to request indexing for `/jee-main-college-predictor`.
- [ ] Bing Webmaster Tools: import the site from Search Console.
- [ ] Run `SITE_URL=https://<domain> npm run indexnow` (the key file is in `public/`).
- [ ] Run Lighthouse on the hub page on mobile. Target 95 or more.
- [ ] After each new page goes live, request indexing for it in Search Console and Bing (latest: `/college-admissions-calculator`, and the MBBS abroad pages: `/mbbs-abroad`, `/mbbs-abroad/university-finder`, `/mbbs-abroad/eligibility-checker`, `/mbbs-abroad/cost-calculator`, `/mbbs-abroad/loans-and-scholarships`, `/mbbs-abroad/document-checker`).
- [ ] View source on 3 live pages and confirm `<link rel="canonical">` is the clean URL (no `.html`, same domain you are indexing).
- [ ] Open `/robots.txt`, `/sitemap-index.xml`, `/llms.txt` and `/.well-known/security.txt` on the live domain.
- [ ] Check the social preview of the hub page (paste the link into WhatsApp or a Facebook/LinkedIn debugger).

## SEO growth tasks (from the GSC review on 2026-11-18)

Content work done on 2026-11-18: the documents, undertaking and process guides were rewritten against the JoSAA 2026 business rules; seven new guides were added (Freeze/Float/Slide, mock allotment and rounds, eligibility, fees and refunds, CSAB special rounds, category certificate formats, NTA score vs percentile); the percentile page gained rank-to-percentile tables using NTA's 2026 candidate count; the JEE Advanced page title now says "IIT".

- [ ] Fix the www/apex redirect (top of this file), then request indexing in Google Search Console and Bing for:
  `/guides/josaa-freeze-float-slide`, `/guides/josaa-mock-allotment-and-rounds`, `/guides/josaa-eligibility-criteria`,
  `/guides/josaa-seat-acceptance-fee-and-refund`, `/guides/csab-special-rounds`, `/guides/josaa-category-certificate-formats`,
  `/guides/nta-score-vs-percentile`, plus the updated `/guides/documents-required-for-josaa-reporting`, `/guides/josaa-undertaking-form`,
  `/guides/josaa-counselling-process`, `/jee-main-percentile-vs-rank` and `/jee-advanced-college-predictor`. Run `npm run indexnow` after the deploy.
- [ ] Backlinks (the site has almost none). Answer real questions on Quora and r/JEENEETards and link a guide only where it answers the question; reach out to school, coaching and education blogs that list counselling resources. Aim for 5 to 10 genuine links in the next month.
- [ ] Connect real JoSAA closing-rank data to the predictor (`loadCutoffs()` in `src/components/predictor/data.ts`). The main keyword will not move without it.
- [ ] JEE Main guides added on 2026-11-22 (cutoff, exam pattern, application form, answer key) use the 2027 bulletin and NTA's 2025 and 2026 result releases. After the JEE Main 2027 Session 2 result (April 2027), add the 2027 cutoff table to `/guides/jee-main-cutoff-for-jee-advanced`, add the 2027 Session 1 and 2 answer key windows to `/guides/jee-main-answer-key-challenge`, and refresh `src/data/marks-percentile-2026.json` (`node scripts/fetch-marks-table.mjs`) once the model is retrained.
- [ ] Before JoSAA 2027 (June): replace the 2026 dates, fees and cut-offs in the guides with the 2027 business rules, and update the percentile page's candidate count once NTA publishes the 2027 result.

## Keep up to date

- [ ] When content changes, update `CONTENT_UPDATED` in `astro.config.mjs` (sitemap `lastmod`) and the `updated` date in each guide's frontmatter. Only change a date when the content changed.
- [ ] Each counselling season: update `examYear` and `hubUpdated` in `src/config.ts`, and re-check every date and rule.
- [ ] `security.txt` expires on 2027-10-30. Update `src/pages/.well-known/security.txt.ts` before then.
