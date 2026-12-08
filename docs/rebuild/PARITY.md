# Parity QA: incomplete draft

**Not ready for the preview acceptance gate.** The capture and scoring matrix is complete, but the visual review is not.
Fix the missing status dots on project cards, then complete visual review of every pair.
Review the missing portrait and tool icons as content gaps before deciding acceptance.

## Confirmed defect

| Severity | Route, width, theme | Finding and likely cause | Evidence |
|---|---|---|---|
| Medium | /projects, 390 px, light; shared card markup also used elsewhere | The shipped badge loses its blue dot. `ProjectList.astro` omits `data-status`, which `shell.css` requires for `.pill[data-status]::before`. Other viewport and theme combinations still need visual review. | [Card crop](parity/diff/projects-card-status.webp) |

## Confirmed content gaps

- /about: portrait video, acknowledged in [TEMPLATES.md](TEMPLATES.md) and [MIGRATION_PAGES.md](MIGRATION_PAGES.md).
- /stack: tool icon artwork, acknowledged in [TEMPLATES.md](TEMPLATES.md) and [MIGRATION_PAGES.md](MIGRATION_PAGES.md).

These are observations, not a complete list. Other omissions named by the template documentation still need visual verification.

## Declared departures checked

- Replacement Orbital lead image and held original thumbnail: [CASE_STUDY_TEMPLATE.md](CASE_STUDY_TEMPLATE.md), Framer comparison; [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md).
- Tablet title size uses the declared fluid scale: measured 50.4 px at 810 px for Orbital, versus the 40 px live Heading 2b recorded in [TOKENS.md](TOKENS.md), Mapping: text styles.
- /playground awaits an owner decision; /portfolio is to become a redirect; the two live Skilling pages are combined as /projects/skilling; /projects/steelhat-studio becomes a card. These are not comparable as like-for-like pages ([PLAN.md](PLAN.md), Routes and Content issues; [DECISIONS.md](DECISIONS.md), D1).

## Capture scores

Each value is the fraction of pixels matching at pixelmatch threshold 0.1. The fold is a limited structural proxy, not a semantic or visual-quality score. The full score includes area present on only one page and is heavily affected by height and shifts; neither score establishes acceptance. Heights are CSS pixels, Framer / rebuild. A high score can be mostly matching empty background.

| Route | Width | Theme | Heights | Fold | Full |
|---|---:|---|---:|---:|---:|
| / | 1440 | dark | 11044 / 6510 | 0.931 | 0.297 |
| / | 1440 | light | 11044 / 6510 | 0.934 | 0.322 |
| / | 390 | dark | 10428 / 7614 | 0.881 | 0.378 |
| / | 390 | light | 10428 / 7614 | 0.902 | 0.406 |
| / | 810 | dark | 13536 / 10060 | 0.930 | 0.362 |
| / | 810 | light | 13536 / 10060 | 0.940 | 0.386 |
| /about | 1440 | dark | 4100 / 2853 | 0.629 | 0.463 |
| /about | 1440 | light | 4100 / 2853 | 0.610 | 0.475 |
| /about | 390 | dark | 4283 / 4053 | 0.276 | 0.584 |
| /about | 390 | light | 4283 / 4053 | 0.211 | 0.577 |
| /about | 810 | dark | 4354 / 3257 | 0.674 | 0.440 |
| /about | 810 | light | 4354 / 3257 | 0.662 | 0.464 |
| /contact | 1440 | dark | 1746 / 1347 | 0.965 | 0.570 |
| /contact | 1440 | light | 1746 / 1347 | 0.970 | 0.572 |
| /contact | 390 | dark | 1455 / 1354 | 0.917 | 0.841 |
| /contact | 390 | light | 1455 / 1354 | 0.928 | 0.849 |
| /contact | 810 | dark | 1630 / 1525 | 0.970 | 0.839 |
| /contact | 810 | light | 1630 / 1525 | 0.984 | 0.849 |
| /projects | 1440 | dark | 9685 / 9174 | 0.726 | 0.396 |
| /projects | 1440 | light | 9685 / 9174 | 0.724 | 0.423 |
| /projects | 390 | dark | 11132 / 11156 | 0.798 | 0.423 |
| /projects | 390 | light | 11132 / 11156 | 0.734 | 0.451 |
| /projects | 810 | dark | 16398 / 17930 | 0.819 | 0.280 |
| /projects | 810 | light | 16398 / 17930 | 0.733 | 0.303 |
| /404 | 1440 | dark | 900 / 1201 | 0.786 | 0.653 |
| /404 | 1440 | light | 900 / 1201 | 0.829 | 0.621 |
| /404 | 390 | dark | 844 / 1450 | 0.910 | 0.525 |
| /404 | 390 | light | 844 / 1450 | 0.914 | 0.532 |
| /404 | 810 | dark | 1080 / 1090 | 0.707 | 0.724 |
| /404 | 810 | light | 1080 / 1090 | 0.876 | 0.867 |
| /projects/skiller-whale | 1440 | dark | 2257 / 2307 | 0.961 | 0.916 |
| /projects/skiller-whale | 1440 | light | 2257 / 2307 | 0.964 | 0.918 |
| /projects/skiller-whale | 390 | dark | 1429 / 1653 | 0.938 | 0.700 |
| /projects/skiller-whale | 390 | light | 1429 / 1653 | 0.946 | 0.705 |
| /projects/skiller-whale | 810 | dark | 2070 / 1954 | 0.688 | 0.660 |
| /projects/skiller-whale | 810 | light | 2070 / 1954 | 0.696 | 0.673 |
| /stack | 1440 | dark | 2605 / 1723 | 0.851 | 0.464 |
| /stack | 1440 | light | 2605 / 1723 | 0.839 | 0.550 |
| /stack | 390 | dark | 6437 / 3363 | 0.855 | 0.383 |
| /stack | 390 | light | 6437 / 3363 | 0.802 | 0.415 |
| /stack | 810 | dark | 3545 / 2168 | 0.831 | 0.430 |
| /stack | 810 | light | 3545 / 2168 | 0.813 | 0.488 |
| /projects/orbital | 1440 | dark | 9659 / 7446 | 0.947 | 0.666 |
| /projects/orbital | 1440 | light | 9659 / 7446 | 0.946 | 0.522 |
| /projects/orbital | 390 | dark | 7861 / 5777 | 0.876 | 0.523 |
| /projects/orbital | 390 | light | 7861 / 5777 | 0.841 | 0.417 |
| /projects/orbital | 810 | dark | 9195 / 5994 | 0.875 | 0.537 |
| /projects/orbital | 810 | light | 9195 / 5994 | 0.745 | 0.394 |
| /projects/orbital-design-system | 1440 | dark | 7400 / 7080 | 0.841 | 0.700 |
| /projects/orbital-design-system | 1440 | light | 7400 / 7080 | 0.845 | 0.646 |
| /projects/orbital-design-system | 390 | dark | 4818 / 3494 | 0.829 | 0.526 |
| /projects/orbital-design-system | 390 | light | 4818 / 3494 | 0.839 | 0.405 |
| /projects/orbital-design-system | 810 | dark | 6741 / 4955 | 0.717 | 0.533 |
| /projects/orbital-design-system | 810 | light | 6741 / 4955 | 0.653 | 0.408 |
| /projects/orbital-rule-engine | 1440 | dark | 23621 / 9853 | 0.635 | 0.316 |
| /projects/orbital-rule-engine | 1440 | light | 23621 / 9853 | 0.637 | 0.162 |
| /projects/orbital-rule-engine | 390 | dark | 9931 / 8712 | 0.733 | 0.624 |
| /projects/orbital-rule-engine | 390 | light | 9931 / 8712 | 0.699 | 0.542 |
| /projects/orbital-rule-engine | 810 | dark | 15954 / 7194 | 0.644 | 0.302 |
| /projects/orbital-rule-engine | 810 | light | 15954 / 7194 | 0.559 | 0.163 |

## Method and outstanding work

Reference: harness captures of the live Framer site from 8 December 2026. Rebuild: local static build captured on the same date, in fresh Chromium contexts with DPR 1 and matching width and theme. Theme assertions check the effective page background and screenshot edges. The harness now accepts the root background and stores both theme keys; the full-page scorer counts unmatched area once. Private home images remain outside the repo.

Run from the repo root, after installing Chromium for Playwright:

```sh
cd apps/site
npm ci
npm run build
node --input-type=module -e 'import {serveBuild} from "./scripts/lighthouse.mjs"; import {resolve} from "node:path"; const s=await serveBuild(resolve("dist")); console.log(s.origin);'
# Leave the server running and use the printed origin in a second terminal.
cd ../../scripts/parity
npm ci
npm run typecheck
npx tsx capture.ts --base <local-origin> --label rebuild --only home --only projects --only about --only contact --only stack --only 404 --only projects/orbital --only projects/orbital-rule-engine --only projects/orbital-design-system --only projects/skiller-whale
npx tsx compare.ts framer rebuild
```

This draft is **not a completed parity review**: most fold and full-page pairs have not been opened and inspected, additional defects and their evidence are not catalogued, the public fold export has not been reviewed or committed, and the intended, content-gap and improvement lists are incomplete. Complete those steps before relying on the verdict. Check hover, focus, theme switching, scroll behaviour, reduced motion, video playback and font loading flash by hand on the preview.
