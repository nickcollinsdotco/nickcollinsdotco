# Inventory

From the Framer export of 2026-12-08 (`scripts/migrate/export`, output in `MIGRATE_OUT/export/`), the live site, and the component dump. Terms follow `/CONTEXT.md`. Raw content stays private; this file holds counts, slugs of live URLs and the decisions Nick needs to make.

Asset sizes and the redirect table are separate: `MIGRATE_OUT/assets/REPORT.md` (private) and `REDIRECTS.md`.

## Counts

| Thing | Count | Notes |
|---|---:|---|
| Projects (CMS) | 30 | 121 fields. 27 visible, 3 Framer-Hidden. |
| Playground items | 171 | 6 fields. 34 featured. 11 Hidden, of which 7 are also drafts. Only **2 are video**. |
| Side projects | 10 | 7 public, 3 stealth (S1–S3). Hardcoded in a component, not in the CMS. |
| Leftover collections | 5 | 111 items in total. Not migrated (Nick's decision 6). |
| Pages | 9 live, 5 draft | Plus the project detail template. |
| Old URLs | 45 | 36 live, 3 hidden but reachable, 5 draft, 1 redirect. |
| Sitemap URLs | 13 | Only 5 project pages are in it. |
| Asset URLs | 1,053 | 1,018 images, **6 videos**, 29 files (fonts and one CV PDF). |
| Code components | 15 | 5 are used on live pages. |
| Colour styles / text styles | 105 / 22 | Normalised to about 20 tokens in Phase 1. |

## The five case studies

| Case study | Role | New URL | Framer source rows | State today |
|---|---|---|---|---|
| Orbital | overview | `/projects/orbital` | `orbital` (+ hidden `orbital-long`, `orbital-copy`) | Indexed. 7 numbered images. |
| Orbital Rule Engine | deep dive | `/projects/orbital-rule-engine` | `orbital-rule-engine` | Indexed. Galleries 9/11/3/8/9. |
| Orbital Design System | deep dive | `/projects/orbital-design-system` | `orbital-design-system` | Indexed. 6 numbered images. One long description, no case fields. |
| Skilling | standalone | `/projects/skilling` (new) | `skilling-onboarding-2.0` + `skilling-trader` | Both `noindex`, not in the sitemap. Onboarding has the story; Trader has 6 images. |
| Skiller Whale | standalone | `/projects/skiller-whale` | `skiller-whale` | `noindex`. A thumbnail and one sentence. |

## Proposed split for the other 24 rows

**21 cards** (no page; listed on `/projects`; images go to the Playground tagged by project):

`deo-vr`, `steelhat-studio`, `vincent-demonchaux`, `hard-rock-bet`, `szs`, `study-smarter`, `alison-bethell-collins-design`, `the-entrepreneur`, `redmenta`, `redmenta-ux-audit`, `armstrong-operations`, `dreamz`, `instaslots`, `pirateplay`, `winny`, `new-century-education`, `kew-labs`, `edv`, `revenuecat`, `skilling-design-system`, `skilling-rebrand`.

**3 Framer-Hidden rows:** `orbital-copy`, `orbital-long`, `tradeify`. Treated as `private` until Nick says otherwise. See decision 2.

## Decisions for Nick (Gate A unless marked sooner)

1. **Two cards lose an indexed page.** `steelhat-studio` and `vincent-demonchaux` are the only non-case-study projects that are in the sitemap and indexed. Each has 6 images and about 300 characters of copy. As cards their URLs redirect to `/projects`. OK, or should Steelhat stay a short page?
2. **Three hidden rows are reachable by URL today** (HTTP 200, `noindex`): `/projects/orbital-copy`, `/projects/orbital-long`, `/projects/tradeify`. PLAN.md says Tradeify work isn't on the site. Default in the rebuild: all three return 404, and the two Orbital drafts are used only as private source material for the Orbital v0. Confirm. If you want the Tradeify page gone before launch, that's a Framer edit and needs your OK.
3. **Colleague names.** The Team field holds people's names on 6 rows (some look like placeholders). The migration drops them and public pages credit roles only, per the rules. Separately, product screenshots show people's names inside the UI (user lists, version history). Are those demo data, or do the images need redacting?
4. **Template leftovers to drop.** `skilling-design-system` and `skilling-rebrand` carry placeholder clients and teams. `armstrong-operations` is a card for the client itself, with a thumbnail only. Drop all three, or keep as cards?
5. **Four casino brand cards** (`dreamz`, `instaslots`, `pirateplay`, `winny`) have a thumbnail and nothing else. Keep as four cards, or fold into Orbital as supporting visuals?
6. **Status `INFO`** is set on `study-smarter`, `revenuecat` and `tradeify`. What should it display as? (The schema keeps it as `info`.)
7. **Playground: 11 hidden items.** Confirm they're retired rather than confidential, so they become `delisted` (in the repo, not built). Otherwise they stay `private`. The contact sheet lists them.
8. **CV.** The export found one CV link anywhere, drafts included: a Dropbox link to a 2026 PDF, used in the nav. The second PDF the plan mentions isn't linked from the site. Which one becomes `/cv.pdf`?
9. **Side-project GitHub links.** Two rows carry a repository link that the live component hides. Migrate them hidden, or drop them?

## Conflicts and fixes (no decision needed unless you disagree)

| Finding | Handling |
|---|---|
| "Orbital dates: 2021–2026 vs Q4 2023–Q1 2026" | Not a conflict. "2021-2026" is the heading beside *Recent Projects*, a range for all the work. Orbital's own field says Q4 2023 – Q1 2026. That's what ships. |
| Orbital's status is `WIP` in the CMS but its page shows SHIPPED | Ships as `shipped`, matching what the live page shows. Flagged in the Orbital v0 note for you to correct. |
| Home shows two availability lines: "Available from: October 2026" and, at another breakpoint, "Available: January 2026" | Both replaced by the single Availability field. |
| Nav has "BOOK A CALL" (Google Calendar) | Dropped (decision 5). |
| Redmenta / Study Smarter status mismatch between home and `/projects` | CMS says Redmenta `SHIPPED`, Study Smarter `INFO`. The CMS value is the source. |
| Rule Engine's Challenge, Objectives, Approach and Results are byte-identical to Orbital's | Rewritten in the v0, as CASE_STUDIES.md says. |
| Order numbers repeat (`2`, `3` and `19` twice, `20` four times) | Renumbered 1…n in current display order at migration. |
| Every page shares one title suffix ("Product Designer") and one meta description | New titles and descriptions use the approved positioning ("Design engineer"). Drafted in Phase 1 for your skim. |
| `/stack` contains an unused contact form from the template ("Project Budget", "One spot available for Jun, 2025") | Not migrated. |
| `/portfolio` links to Dribbble, Behance, Twitter and LinkedIn home pages | Not migrated; the page becomes a redirect. |
| 25 of 30 project pages are `noindex` and missing from the sitemap | Their redirects carry no search weight. Only the 5 indexed pages matter for SEO. |
| `/404` is in the sitemap | Removed. It returns 404 already. |
| GA4 tag is live in the HTML | Removed with the move (decision 4). |

## What the schema has to hold

- `status`: SHIPPED, WIP, CANCELLED, ON HOLD, INFO map 1:1 to the planned enum.
- `timeline`: values look like "Q4 2023 - Q1 2026", "2024" and blank. The schema needs quarter precision and an optional end.
- `category`: a comma-separated string today ("Product Design, Software"). Becomes `tags[]`.
- `thumbnail.video`: 2 projects use a video thumbnail (`deo-vr`, `steelhat-studio`). Posters are required.
- Side-project statuses: LIVE, BETA, ALPHA, WIP, STEALTH. Two rows have a URL.
- Playground: title, image, optional video, featured, hidden, order. 22 images are shared with a project, which gives a first pass at `project` tags.

## Media

- 6 videos in total (83 MB): 2 playground, 2 project thumbnails, 2 on `/about`. Both playground videos lack a poster.
- 1,018 image URLs, 415 MB, 909 distinct files. The **public image set is 253 originals, 168 MB**: case studies 12 MB, other projects 23 MB, playground 132 MB.
- 10 animated GIFs account for 108 MB of the playground. 89 playground images are over 2,400 px (75 MB).
- Handling is D10 in `DECISIONS.md`: images in Git, playground normalised, GIFs converted to video, video on R2 once approved.
- The contact sheet for the 171 playground items is at `MIGRATE_OUT/contact-sheet/index.html` (open it in a browser; tick, annotate, download `keep-list.json`).
- The CV link is a Dropbox share page, not a file. I need the PDF itself for `/cv.pdf`.
- Fonts: the project references 27 families. The rebuild keeps Open Sauce Sans and Geist Mono. The side-projects table uses Fragment Mono today; tokens v1 maps it to Geist Mono.

## Code components

Used on live pages: the side-projects list and terminal loader (home), the video player (playground), the dither veil and scroll progress bar (about, projects). The other 10 have no direct instance on a live page; 4 of those are overrides, which the count can't see (the theme switcher is one, and it's clearly live). Sources are in `MIGRATE_OUT/components/`. `framer/LabsList.tsx` in this repo is an older copy of the side-projects list.

## Gaps in the export

- Page SEO settings and site-wide custom code can't be read through Framer's API. Titles, descriptions, canonical and OG tags were taken from the live HTML instead (38 pages).
- Text inside nested component definitions (nav, footer, some cards) isn't in the page dumps. The migration reads those from the live HTML where needed, and the parity captures show them.
- Draft pages were exported privately and never requested from the live site.
