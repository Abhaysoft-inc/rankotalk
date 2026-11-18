# Blog CMS: implementation plan

The plan is an SEO-first blog for RankOtalk with three parts: a public blog, an admin panel to write and manage posts, and a backend in the same Astro project. Posts live in MongoDB, and images live in Cloudinary or Cloudflare R2.

The public blog pages stay static HTML, so the site keeps its 100 PageSpeed scores. Only the admin panel and the API run as server functions.

Follow `.claude/CLAUDE.md` throughout. That means the design rules (flat, 4px radius, tokens only), the content rules (real sources, no invented numbers) and the new-page checklist.

---

## 1. Decisions at a glance

| Area | Decision | Why |
| --- | --- | --- |
| Framework | Keep **Astro** with `output: 'static'`, and add the **`@astrojs/vercel` adapter** so that chosen routes run on demand (`export const prerender = false`) | One repo and one stack. Public pages stay static; only admin and API routes run as functions. |
| Public blog rendering | **Built at build time from MongoDB.** Publishing triggers a **Vercel Deploy Hook**, which rebuilds the site in about a minute. | Static HTML is the fastest and most crawlable option, with no database calls on page views. |
| Admin | `/admin/*` routes with **Preact islands**, server-rendered and behind auth | Matches the existing islands. Ships no JavaScript to public pages. |
| Content format | **Markdown** as the source of truth, rendered with remark/rehype | Portable, diffable, and produces clean semantic HTML. It is the same pipeline the current guides use. |
| Editor | **CodeMirror 6** Markdown editor with a toolbar and live preview | Framework-agnostic and light. Authors can't produce messy HTML. |
| Database | **MongoDB Atlas** (free M0 cluster to start), with the official `mongodb` driver and **zod** validation | You asked for MongoDB. zod is already in Astro (`astro/zod`). |
| Media | **Cloudinary for v1**, behind a `MediaStorage` interface, so **R2** can be swapped in later | Cloudinary resizes and converts formats on the fly (`f_auto,q_auto`, `w_…`), which is what image SEO needs. R2 is cheaper at scale but needs our own resizing. See section 9. |
| Auth | Email and password (argon2id hashes), opaque session IDs stored in MongoDB, httpOnly cookies, roles | Few users, no third-party dependency, and sessions can be revoked. |
| Scheduling | Vercel Cron calls an endpoint that publishes due posts | No extra service. |

Check the current free-tier limits for MongoDB Atlas, Cloudinary, Cloudflare R2 and Vercel before launch. They change.

---

## 2. Architecture

```
                        ┌────────────────────────── Vercel ───────────────────────────┐
 Reader ──► CDN ──────► │ Static HTML: /blog, /blog/[slug], /blog/tag/…, /authors/…   │
                        │   (built from MongoDB at build time)                        │
                        │                                                             │
 Admin  ──► /admin/* ──►│ On-demand routes (prerender = false) + middleware auth      │
                        │ /api/admin/* ──► MongoDB Atlas (posts, users, media, …)     │
                        │        │                                                    │
                        │        ├──► Cloudinary / R2 (signed direct uploads)         │
                        │        └──► Deploy Hook ──► rebuild ──► new static pages     │
                        │ /api/cron/* (Vercel Cron) ──► publish scheduled posts       │
                        └─────────────────────────────────────────────────────────────┘
```

- **Build time:** `getStaticPaths()` reads published posts, categories, tags and authors from MongoDB. A database outage can't take the live site down; at worst one build fails, and the previous deploy stays live.
- **Request time:** only `/admin/*`, `/api/*` and the draft preview touch MongoDB.
- **Uploads** go straight from the browser to Cloudinary or R2 using a signature from our API. Large files never pass through a Vercel function, which has a request body limit of about 4.5 MB.

---

## 3. Data model (MongoDB)

All documents carry `createdAt` and `updatedAt`. IDs are `ObjectId`. Each collection has a zod schema in `src/lib/db/schemas.ts`, validated on every write.

### `posts`

| Field | Type | Notes |
| --- | --- | --- |
| `slug` | string, unique | Lowercase, hyphenated, at most 75 characters, no stop-word stuffing, no year. Editable, and changes create a redirect (see `redirects`). |
| `status` | `draft` \| `scheduled` \| `published` \| `archived` | Only `published` reaches the public site. |
| `title` | string | The H1. Keep it under about 70 characters. |
| `seoTitle` | string? | The `<title>` tag. Falls back to `title`. At most 60 characters including ` \| RankOtalk`. |
| `metaDescription` | string | 70–160 characters. Required to publish. |
| `excerpt` | string | Used on cards and in RSS. |
| `contentMd` | string | Markdown source. H2 and below only, because the title is the only H1. |
| `contentHtml` | string | Cached, sanitized HTML, rendered on save. |
| `toc` | `{depth, text, id}[]` | Extracted on save. |
| `coverImage` | `{mediaId, url, width, height, alt}` | Alt text is required. Also used as the OG image source. |
| `ogImage` | same shape? | Optional override, 1200×630. |
| `authorId` | ObjectId → `users` | Required. |
| `reviewerId` | ObjectId? | "Reviewed by", for E-E-A-T. |
| `categoryId` | ObjectId → `categories` | Exactly one. |
| `tagIds` | ObjectId[] → `tags` | At most 5. |
| `focusKeyword` | string | One primary query per post. Unique across published posts, to prevent cannibalization. |
| `secondaryKeywords` | string[] | Synonyms and long-tail variants. |
| `searchIntent` | `informational` \| `navigational` \| `transactional` \| `commercial` | Guides the format. |
| `schemaType` | `BlogPosting` \| `Article` \| `NewsArticle` | Default is `BlogPosting`. |
| `faqs` | `{q, a}[]` | Rendered visibly, plus FAQPage JSON-LD. Answers are plain text. |
| `sources` | `{label, url}[]` | At least one for any post with facts or figures. Shown at the end. |
| `canonicalUrl` | string? | Only for syndicated content. Default is self-canonical. |
| `noindex` | boolean | For thin or temporary posts. Excluded from the sitemap. |
| `relatedPostIds` | ObjectId[] | Picked by hand. Suggestions come from tag and keyword overlap. |
| `wordCount`, `readingMinutes` | number | Calculated on save. |
| `publishedAt` | Date? | Set on first publish and never moved later. |
| `contentUpdatedAt` | Date | Bumped only when the content meaningfully changes. Drives `dateModified` and sitemap `lastmod`. |
| `lastReviewedAt` | Date? | Shown as "Last reviewed". |
| `scheduledFor` | Date? | For `scheduled` posts. |
| `seoReport` | `{score, checks[]}` | Cached result of the SEO checks in section 7. |

Indexes: `{slug: 1}` unique; `{status: 1, publishedAt: -1}`; `{tagIds: 1}`; `{categoryId: 1}`; `{focusKeyword: 1}`; `{status: 1, scheduledFor: 1}`; plus a text index on `title`, `excerpt` and `focusKeyword` for admin search.

### Other collections

| Collection | Key fields | Indexes |
| --- | --- | --- |
| `revisions` | `postId`, `title`, `contentMd`, `editedBy`, `note` | `{postId: 1, createdAt: -1}`. Keep the last 50 per post. |
| `categories` | `slug`, `name`, `description` (shown on the category page, 100+ words), `seoTitle`, `metaDescription`, `parentId?`, `order` | `{slug: 1}` unique |
| `tags` | `slug`, `name`, `description` | `{slug: 1}` unique |
| `users` | `name`, `slug`, `email`, `passwordHash`, `role` (`admin`, `editor` or `author`), `bio`, `avatar`, `credentials` (for example "IIT alumnus, 5 years counselling"), `sameAs` (LinkedIn and other links), `active` | `{email: 1}` and `{slug: 1}` unique |
| `sessions` | `userId`, `tokenHash`, `expiresAt`, `ip`, `userAgent` | TTL index on `expiresAt` |
| `loginAttempts` | `key` (email or IP), `at` | TTL index (15 minutes), for rate limiting |
| `media` | `provider` (`cloudinary` or `r2`), `key`/`publicId`, `url`, `width`, `height`, `bytes`, `format`, `alt`, `caption`, `credit`, `uploadedBy` | `{key: 1}` unique |
| `redirects` | `from`, `to`, `status` (301 or 308), `reason` | `{from: 1}` unique |
| `auditLog` | `userId`, `action`, `target`, `at`, `diff?` | `{at: -1}` |
| `settings` | a single document: default OG image, organization info, posts per page, blog intro text | — |

---

## 4. URLs and routing

| URL | Rendering | Notes |
| --- | --- | --- |
| `/blog` | static | Latest posts, page 1. |
| `/blog/page/[n]` | static | Each page is self-canonical. Google no longer uses `rel=prev/next`, so plain links to the next and previous pages are enough. |
| `/blog/[slug]` | static | The post. |
| `/blog/category/[slug]` | static | Category hub with an intro text and its posts. |
| `/blog/tag/[slug]` | static | `noindex, follow` until the tag has 3 or more posts, so thin tag pages stay out of the index. |
| `/authors/[slug]` | static | Author profile with ProfilePage schema. Important for E-E-A-T. |
| `/blog/rss.xml` | static | RSS feed via `@astrojs/rss`. |
| `/sitemap-blog.xml` | static | Built from MongoDB with the real `contentUpdatedAt`. Listed in `robots.txt` and submitted to Search Console. |
| `/admin/**` | on demand | Auth required. `noindex` header and meta, and disallowed in `robots.txt`. |
| `/api/admin/**`, `/api/cron/**` | on demand | Auth or cron secret required. |

- **Keep the existing `/guides/*` URLs.** They are already indexed. Move them into MongoDB later only if you want to manage them in the admin, and if their URLs change, add 301s.
- **Slug changes:** when a published post's slug changes, insert `{from: oldPath, to: newPath, status: 301}` into `redirects`. `astro.config.mjs` loads all redirects at build time (with top-level `await`) into Astro's `redirects` option, which the Vercel adapter turns into real 301/308 responses at the edge.
- URLs keep the site's current style: lowercase, no trailing slash, and `cleanPath()` for every canonical URL.

---

## 5. Public frontend

New components go in `src/components/blog/`. They reuse `Base`, `SEO`, `Breadcrumbs`, `FAQ` and `AuthorBox`.

**Post page layout**, top to bottom:
1. Breadcrumbs: Home › Blog › Category › Post.
2. H1, then a byline: author (linked), "Reviewed by" if set, the published date and "Updated" date when they differ, and the reading time.
3. Cover image, using `fetchpriority="high"`, with width and height set and a `srcset`.
4. The excerpt as the lead paragraph.
5. A table of contents when the post has 3 or more H2s.
6. The content: sanitized HTML with the existing `.prose` styles. Tables are wrapped in `.table-wrap`.
7. FAQ, if the post has one.
8. Sources list.
9. Author box with bio, credentials and links.
10. Related posts (3), then a call to action for the relevant tool (for example the JEE predictor or the MBBS tools).

**Other pages:**
- **Blog index:** a featured post, then a grid of cards, plus category links.
- **Category, tag and author pages:** an intro, then post cards with pagination.

**Images:** Cloudinary URLs are built in `src/lib/media/url.ts`, for example `.../f_auto,q_auto,w_800/<publicId>`. The `srcset` uses widths 400, 800 and 1200. Cards use `loading="lazy"`.

**Shared styles:** `.prose` from `global.css`. Add styles for figures, captions and code blocks, all within the design tokens.

**Public pages ship zero JavaScript.**

---

## 6. SEO specification

### Meta, for every post

- `<title>`: `seoTitle ?? title`, plus ` | RankOtalk` when the total stays within 60 characters.
- `meta description`, `canonical` (self-canonical unless `canonicalUrl` is set), and `robots`: `index, follow, max-image-preview:large`, or `noindex, follow` when `noindex` is true.
- **Open Graph:** `og:type=article`, `article:published_time`, `article:modified_time`, `article:section` (the category), `article:tag` (one per tag), and a 1200×630 `og:image`. The image comes from Cloudinary as `c_fill,w_1200,h_630` of the cover image, or from `ogImage`.
- **Twitter:** `summary_large_image`.

### JSON-LD

Builders are added to `src/lib/schema.ts`:

| Page | Schema |
| --- | --- |
| Post | `BlogPosting` with `headline`, `description`, `image` (array: 1200×630, 1200×900, 1200×1200 crops), `datePublished`, `dateModified` (= `contentUpdatedAt`), `author` (`Person` with `name`, `url` = author page, `sameAs`), `publisher` (`Organization` with logo), `mainEntityOfPage`, `articleSection`, `keywords`, `wordCount` and `inLanguage`. Also `BreadcrumbList`, and `FAQPage` when the post has FAQs. |
| Author page | `ProfilePage` with `mainEntity: Person` (name, image, description, `sameAs`) |
| Category, tag, index | `CollectionPage` plus `BreadcrumbList` |

Notes:
- Google shows FAQ rich results only for a few authoritative sites, and has retired HowTo rich results. Keep the FAQ markup, because it is still valid and still helps Bing and AI answers, but don't promise rich results.
- The visible FAQ and the schema always come from the same `faqs` array, so they can't differ.
- Never add `aggregateRating` or `review` without real reviews.

### Sitemaps, feeds and robots

- `sitemap-blog.xml` lists published, indexable posts with `<lastmod>` = `contentUpdatedAt`, plus category pages and the author pages of authors with posts. Tag pages appear only once they are indexable.
- `robots.txt` gets a second `Sitemap:` line and `Disallow: /admin` and `Disallow: /api`.
- `llms.txt` gets a "Blog" section listing published posts.
- The RSS feed is linked from `<head>` (`<link rel="alternate" type="application/rss+xml">`) and from the blog index.

### Content and keyword rules (enforced in the admin; see section 7)

- **One focus keyword per post.** The admin blocks publishing a post whose focus keyword already belongs to another published post, and suggests merging or re-targeting instead. This prevents cannibalization, the "josaa documents required" problem.
- **Taxonomy:**
  - A small, fixed set of categories, about 5–8, such as JEE Main, JoSAA and Counselling, MBBS Abroad, and US Admissions.
  - Tags are created only by editors, at most 5 per post.
  - Tag pages are noindexed until they have 3 or more posts.
- **Internal links:** each post needs at least 2 links to other posts or tools. The editor suggests links based on tag and keyword overlap; there is no automatic linking.
- **Freshness:** show "Updated" only when `contentUpdatedAt` changes. Fixing a typo doesn't count; the editor has an "This is a content update" checkbox.

---

## 7. Admin panel

All admin routes use `prerender = false`, sit behind `middleware.ts` auth, carry `X-Robots-Tag: noindex` and are excluded from the sitemap. They use the same design tokens as the site.

**Screens**

| Screen | Features |
| --- | --- |
| Login | Email and password, a rate-limited error message, and "Log out all sessions". |
| Dashboard | Counts of drafts, scheduled and published posts; posts that need review (`lastReviewedAt` older than 6 months); the list of posts with SEO warnings. |
| Posts list | Search, filters (status, category, tag, author), sorting, bulk archive. |
| Post editor | Two columns: the editor (CodeMirror Markdown with a toolbar for headings, bold, links, tables, image inserts and callouts) and a live preview using the real renderer. A sidebar holds: status and schedule, slug, SEO title and description with live character counters, focus and secondary keywords, intent, category and tags, cover image, author and reviewer, FAQs (repeater), sources (repeater), related posts, `noindex`, a canonical override, the SEO panel, a SERP preview (title, URL and description as Google would show them) and revision history with restore. Drafts autosave every 10 seconds; `contentUpdatedAt` is bumped only on an explicit content update. |
| Media library | Upload (drag and drop), a grid with search, alt text, caption and credit editing, and "used in" information. Deleting is blocked while the image is used. |
| Categories and tags | Create and edit, with a description, SEO fields and post counts, and merging of two tags (with redirects). |
| Authors and users | Profile fields for E-E-A-T (bio, credentials, `sameAs`), roles, and deactivating a user. |
| Redirects | List, add, edit and delete, with a check for redirect chains and loops. |
| Settings | Organization info, the default OG image, and posts per page. |

**Roles**

| Action | Author | Editor | Admin |
| --- | --- | --- | --- |
| Write and edit own drafts | ✓ | ✓ | ✓ |
| Edit others' posts, publish, schedule | | ✓ | ✓ |
| Taxonomy, media deletion, redirects | | ✓ | ✓ |
| Users and settings | | | ✓ |

**SEO panel checks** are pure functions in `src/lib/blog/seo-checks.ts`, with tests. Each check returns pass, warn or fail with a fix-it message. Fails block publishing; warnings don't.

| Check | Rule | Level |
| --- | --- | --- |
| SEO title length | Up to 60 characters including the brand | Fail if over 65, warn if over 60 |
| Meta description | 70–160 characters | Fail if missing; otherwise warn |
| Focus keyword placement | In the title, slug, meta description, first 100 words and at least one H2 | Warn for each one missing |
| Keyword cannibalization | Focus keyword not used by another published post | Fail |
| Headings | No H1 in the content; no skipped levels (H2 → H4) | Fail for an H1; warn for skips |
| Images | Every image has alt text; cover image present | Fail |
| Internal links | At least 2 internal links | Warn |
| Sources | At least 1 source when the post contains numbers, percentages or dates | Warn |
| Length | At least 600 words for informational posts | Warn |
| Slug | At most 75 characters, no year, no stop-word runs | Warn |
| FAQ | Answers in plain text, 2–8 questions | Warn |
| Readability | Average sentence length 25 words or fewer; paragraphs of 4 sentences or fewer | Warn |

The score is shown as guidance only, not as a target. Keyword density is not scored, because counting it encourages stuffing.

---

## 8. Backend API

All routes are in `src/pages/api/`. Input is validated with zod, responses are JSON, errors follow `{error: {code, message}}`, and every write goes into `auditLog`.

| Method | Route | Role |
| --- | --- | --- |
| POST | `/api/admin/auth/login` | public, rate-limited |
| POST | `/api/admin/auth/logout` | any |
| GET | `/api/admin/posts?status=&q=&page=` | author+ |
| POST | `/api/admin/posts` | author+ |
| GET, PATCH | `/api/admin/posts/[id]` | author+ (own) / editor+ |
| POST | `/api/admin/posts/[id]/publish` · `/unpublish` · `/schedule` | editor+ |
| GET | `/api/admin/posts/[id]/revisions` · POST `/restore/[revId]` | author+ (own) / editor+ |
| POST | `/api/admin/render` (Markdown → sanitized HTML + TOC + SEO report, for the preview) | author+ |
| GET, POST, PATCH, DELETE | `/api/admin/categories`, `/tags`, `/redirects`, `/users` | per the roles table |
| POST | `/api/admin/media/sign` (returns a signed upload for Cloudinary or a presigned PUT for R2) | author+ |
| POST | `/api/admin/media` (saves metadata after the upload) | author+ |
| PATCH, DELETE | `/api/admin/media/[id]` | editor+ |
| POST | `/api/admin/deploy` (triggers a rebuild by hand) | editor+ |
| GET | `/api/cron/publish-scheduled` (requires `Authorization: Bearer $CRON_SECRET`) | cron |
| GET | `/admin/preview/[id]` (renders a draft with the real post template, `noindex`) | author+ |

**Shared libraries**
- `src/lib/db/client.ts`: one cached `MongoClient` per serverless instance (on `globalThis`), so connections are not opened on every request.
- `src/lib/blog/render.ts`: unified → `remark-parse` → `remark-gfm` → `remark-rehype` → `rehype-slug` → **`rehype-sanitize`** (allow-list) → table wrapper, external links get `rel="noopener"`, Cloudinary images get `srcset` → `rehype-stringify`. It runs on save, and the HTML is cached in `contentHtml`.

---

## 9. Media: Cloudinary vs Cloudflare R2

| | Cloudinary | Cloudflare R2 |
| --- | --- | --- |
| What it is | Image CDN with on-the-fly transformations | S3-compatible object storage, with no egress fees |
| Resizing and format conversion | Built in via the URL (`f_auto,q_auto,w_800`, `c_fill` for OG crops) | Not included. Resize at upload with `sharp` into fixed widths, or pay for Cloudflare Images. |
| Free tier | A monthly credit allowance (check current terms) | A storage and operations allowance, with free egress (check current terms) |
| Upload | Signed direct upload (the server signs the parameters) | Presigned PUT URL via `@aws-sdk/client-s3` |
| Best for | v1: zero image pipeline work, responsive images and OG crops for free | Scale and lowest cost, if images become many or large |

**Recommendation:** Cloudinary for v1.

Code against an interface in `src/lib/media/storage.ts`:

```ts
interface MediaStorage {
  signUpload(input: { folder: string; contentType: string; bytes: number }): Promise<SignedUpload>;
  url(key: string, opts?: { width?: number; height?: number; crop?: 'fill' | 'fit'; format?: 'auto' }): string;
  delete(key: string): Promise<void>;
}
```

`cloudinary.ts` and `r2.ts` both implement it. Switching providers is a configuration change plus a one-time migration script that copies objects and rewrites the `media` documents.

**Upload rules**
- Accept only JPEG, PNG, WebP and AVIF, at most 5 MB.
- Read width and height on upload and store them, so pages can set image dimensions.
- Lock uploads to the `rankotalk/blog/` folder.
- Strip EXIF data (Cloudinary does this by default; with R2, strip it during the `sharp` step).

---

## 10. Auth and security

- **Passwords:** argon2id (`@node-rs/argon2`, which ships prebuilt binaries suitable for Vercel). There is no public sign-up; the first admin is created by a seed script (`npm run seed:admin`).
- **Sessions:** a random 32-byte token in an `httpOnly; Secure; SameSite=Lax; Path=/` cookie. Only a SHA-256 hash of the token is stored in `sessions`. Sessions last 7 days with sliding renewal, and can be revoked.
- **CSRF:** every mutating request needs a matching `X-CSRF-Token` header (double-submit cookie). `SameSite=Lax` is the second layer.
- **Rate limiting:** 5 failed logins per 15 minutes per email and per IP, tracked in `loginAttempts` with a TTL index.
- **Authorization:** `middleware.ts` protects `/admin/**` and `/api/admin/**`. Each route also checks the role and ownership on the server.
- **XSS:** Markdown is rendered through `rehype-sanitize`, both in the preview and on save. Raw HTML in Markdown is either disallowed or allow-listed, with no `<script>`, inline event handlers or `javascript:` URLs.
- **Headers:** a strict Content Security Policy on `/admin/**`. Public pages keep the current `vercel.json` headers.
- **Secrets** live only in Vercel environment variables. The MongoDB user has read and write rights on the `rankotalk` database only. Because Vercel functions use changing IPs, Atlas network access must be open (`0.0.0.0/0`), so rely on a long random password and a least-privilege user.
- **Audit log** of every publish, delete, role change and redirect.
- **Backups:** a weekly `mongodump` (GitHub Action or by hand) on top of Atlas snapshots, if the plan includes them.

---

## 11. Publishing pipeline

1. An editor clicks **Publish**. The API validates the post (zod plus the SEO checks with level "fail"), sets `status=published` and `publishedAt` (first time only), writes a revision and an audit entry, then calls `VERCEL_DEPLOY_HOOK_URL`.
2. Vercel rebuilds. `getStaticPaths()` reads from MongoDB, and the new and changed pages, `sitemap-blog.xml`, RSS and `llms.txt` are regenerated.
3. **IndexNow:** an `astro:build:done` integration pings IndexNow with the URLs of posts whose `contentUpdatedAt` is newer than the stored `lastIndexNowAt` (kept in `settings`).
4. The admin shows "Live in about 1–2 minutes" and a link to the post. Remind editors to request indexing in Search Console for important posts. Google's Indexing API is only for job postings and livestreams, so it doesn't apply here.

**Scheduled posts:** `vercel.json` defines a cron that calls `/api/cron/publish-scheduled`. It publishes every post where `status=scheduled` and `scheduledFor <= now`, then triggers one rebuild. The Hobby plan limits how often cron jobs can run (check the current limits); if it only allows daily runs, schedule posts by date, not by hour.

**Unpublish or delete:** set `status=archived`. Rebuilding removes the page, which then returns 404. Better: when an equivalent post exists, add a 301 to it.

**Debounce:** if several publishes happen within 60 seconds, trigger only one rebuild. Store `pendingDeployAt` in `settings` and check it before calling the hook.

---

## 12. Environment variables

| Variable | Used by | Notes |
| --- | --- | --- |
| `MONGODB_URI` | build, API | Atlas connection string |
| `MONGODB_DB` | build, API | `rankotalk` |
| `SESSION_SECRET` | API | 32+ random bytes, used to derive CSRF tokens |
| `CRON_SECRET` | cron route | Vercel sends it as a bearer token |
| `VERCEL_DEPLOY_HOOK_URL` | publish | From Vercel → Settings → Git → Deploy Hooks |
| `MEDIA_PROVIDER` | API | `cloudinary` or `r2` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | API, build | If using Cloudinary |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | API | If using R2 |
| `SITE_URL`, `PUBLIC_GOOGLE_SITE_VERIFICATION` | existing | Unchanged |

Add them all to `.env.example`, with empty values.

---

## 13. Project structure (new files)

```
astro.config.mjs                 # + @astrojs/vercel adapter, redirects loaded from MongoDB
vercel.json                      # + crons
src/middleware.ts                # auth for /admin and /api/admin, noindex header
src/lib/db/{client,collections,schemas}.ts
src/lib/auth/{password,session,csrf,rate-limit,roles}.ts
src/lib/media/{storage,cloudinary,r2,url}.ts
src/lib/blog/{render,seo-checks,slug,reading-time,related,queries}.ts   # + *.test.ts
src/lib/schema.ts                # + blogPostingLd, profilePageLd, collectionPageLd
src/components/blog/{PostCard,PostMeta,Toc,Sources,RelatedPosts,Pagination}.astro
src/components/admin/{Editor,SeoPanel,SerpPreview,MediaPicker,TagInput,Repeater,...}.tsx
src/pages/blog/index.astro
src/pages/blog/page/[n].astro
src/pages/blog/[slug].astro
src/pages/blog/category/[slug].astro
src/pages/blog/tag/[slug].astro
src/pages/blog/rss.xml.ts
src/pages/sitemap-blog.xml.ts
src/pages/authors/[slug].astro
src/pages/admin/{index,login}.astro
src/pages/admin/posts/{index,new,[id]}.astro
src/pages/admin/{media,taxonomy,users,redirects,settings}.astro
src/pages/admin/preview/[id].astro
src/pages/api/admin/**           # section 8
src/pages/api/cron/publish-scheduled.ts
scripts/seed-admin.ts
scripts/migrate-guides.ts        # optional: copy src/content/guides into MongoDB
```

---

## 14. Phases

Each phase ends with `npm test` and `npm run build` passing and a deploy.

### Phase 0: foundations (about 1 day)

- [ ] Add `@astrojs/vercel`. Confirm that existing pages are still prerendered and that `cleanPath()` canonicals are unchanged.
- [ ] Set up a MongoDB Atlas M0 cluster, a database user and `MONGODB_URI` in Vercel and `.env`.
- [ ] Write `src/lib/db/*`: the cached client, zod schemas for every collection, and an index creation script (`npm run db:indexes`).
- [ ] Update `.env.example`.

**Done when:** the build passes, PageSpeed on existing pages is unchanged, and the index script runs.

### Phase 1: public blog, read only (2–3 days)

- [ ] `render.ts` with sanitization, plus tests (script tags stripped, tables wrapped, heading IDs).
- [ ] The post, index, pagination, category, tag and author pages, built from MongoDB at build time.
- [ ] Schema builders, `sitemap-blog.xml`, RSS, `robots.txt` and `llms.txt` updates.
- [ ] Add "Blog" to `NAV`, the footer and the home page (per the `CLAUDE.md` checklist).
- [ ] Seed 2–3 real posts by hand in MongoDB, written to the content rules.

**Done when:** posts render with valid `BlogPosting` and `BreadcrumbList` (Schema Markup Validator), are in `sitemap-blog.xml`, have a canonical without `.html`, and the post page has no client JavaScript.

### Phase 2: admin core (3–5 days)

- [ ] Auth: the seed admin script, login and logout, sessions, CSRF, rate limiting and `middleware.ts`.
- [ ] Posts list and editor (CodeMirror, live preview through `/api/admin/render`, autosave and revisions).
- [ ] Media: `MediaStorage` with Cloudinary, signed direct upload, the media library, and required alt text.
- [ ] `seo-checks.ts` with tests, the SEO panel and the SERP preview.
- [ ] Publish and unpublish, the deploy hook with debounce, and the audit log.

**Done when:** an editor can write, preview, add images, pass the SEO checks and publish, and the post goes live within 2 minutes without anyone touching the code.

### Phase 3: workflow and SEO hygiene (2–3 days)

- [ ] Categories, tags and authors management, with tag merging.
- [ ] Redirects: created automatically on slug change, a management screen, loop and chain checks, and loading at build time.
- [ ] Scheduled publishing through cron.
- [ ] Focus keyword cannibalization check, related-post suggestions and internal link suggestions.
- [ ] Wire the IndexNow build hook.
- [ ] Roles and permissions, enforced on the server.

**Done when:** changing a slug serves a 301 from the old URL, a scheduled post publishes itself, and a duplicate focus keyword blocks publishing.

### Phase 4: polish (optional)

- [ ] "Needs review" queue (posts with `lastReviewedAt` older than 6 months).
- [ ] Optional: migrate `/guides` into MongoDB with `scripts/migrate-guides.ts`, keeping the same URLs or adding 301s.
- [ ] Per-post view counts from Vercel Analytics, shown in the dashboard.
- [ ] R2 implementation of `MediaStorage`, if needed.
- [ ] Weekly backup action.

---

## 15. Testing

- **Unit tests** (Vitest, next to the code): `render.ts` (sanitization, slugs, tables), `seo-checks.ts` (every rule, pass and fail), `slug.ts`, `reading-time.ts`, `related.ts`, schema builders (expected JSON-LD shape), password and session helpers, and role checks.
- **API tests:** run against `mongodb-memory-server`. Cover auth (wrong password, rate limit, expired session), CSRF rejection, role and ownership enforcement, the publish flow (the deploy hook is mocked), and slug change creating a redirect.
- **Build check:** a script that scans `dist/` for title and description lengths, a single H1, a canonical without `.html`, valid JSON-LD and no admin URLs in the sitemap. The existing audit script can be extended for this.
- **Browser tests:** only if you ask for them. Otherwise check in production with PageSpeed Insights, as now.

---

## 16. Costs, limits and risks

| Item | Plan | Watch out for |
| --- | --- | --- |
| Vercel | Hobby | Deployment and cron limits, function duration, and the 4.5 MB request body limit (direct uploads avoid it). Hobby is for non-commercial use; if the site earns money (ads, paid counselling), Vercel's terms require a paid plan. |
| MongoDB Atlas | M0 free | 512 MB storage and shared resources, which is fine for thousands of posts. Network access must be open, so use a strong password and a least-privilege user. |
| Cloudinary | Free plan | Monthly credits; check the dashboard monthly. If you hit the limit, move to R2 through the interface. |
| Build time | — | Grows with the number of posts. Hundreds are fine. Past about 1,000 posts, consider ISR for `/blog/[slug]` (Vercel adapter `isr` with on-demand revalidation) instead of full rebuilds. |

**Risks and mitigations**

| Risk | Mitigation |
| --- | --- |
| A build fails because MongoDB is unreachable | The previous deploy stays live. Retry the deploy. Add a clear build error message. |
| Thin tag or category pages get indexed | Tags are noindexed below 3 posts; categories need an intro text of 100+ words. |
| Keyword cannibalization | Unique focus keyword enforced on publish. |
| XSS from post content | `rehype-sanitize` allow-list and the admin CSP. |
| Admin account takeover | argon2id, rate limiting, revocable sessions, audit log. TOTP 2FA is an optional later addition. |

---

## 17. Open questions

1. Who will write posts: just you, or other authors too? This decides whether Phase 3 roles are needed at launch.
2. Should `/guides` stay as Markdown files in the repo, or move into the admin (Phase 4)?
3. Cloudinary or R2 for v1? The recommendation is Cloudinary.
4. Does the site need comments? They are not planned. They add moderation work, spam and little SEO value; a "Was this helpful?" or "Report an error" link does more.
