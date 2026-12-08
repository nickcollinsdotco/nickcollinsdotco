# Parity QA: review in progress

**Not ready for the preview acceptance gate.**
Fix card status dots, About heading and prose, and the changed history presentation first.
Owner taste calls: tablet case-study scale, compact mobile card summaries and the shortened 404 panel.

## Findings

| Severity | Set | Difference, likely cause | Evidence |
|---|---|---|---|
| Medium | /projects and home cards, 390, 810, 1440; both themes | The coloured status dot is absent. `ProjectList.astro` does not set `data-status`, required by `.pill[data-status]::before` in `shell.css`. | [Badge](parity/diff/projects-390-light-status.webp) |
| Medium | /about, 810 and 1440; both themes | The headline is constrained and gains a line. At 810 the reference uses two lines across roughly 760 px; rebuild uses three within 600 px. `.body-page.about > :is(h1,p)` in `shell.css` imposes the width. | [Heading](parity/diff/about-810-light-heading.webp) |
| Medium | /about, all widths; light | Body prose is black rather than the live secondary grey. `shell.css` does not assign secondary colour to About prose; `tokens.css` defines secondary as #404040. | [Prose](parity/diff/about-390-light-prose.webp) |
| Medium | /about and home history, all widths; both themes | The live rows are disclosures, with one open and the others collapsed. The rebuild shows all summaries as plain rows, changing density and removing visible disclosure controls. `History.astro` emits articles and paragraphs. The imported prose is documented, but this interaction and presentation departure is not explicitly declared. | [History](parity/diff/about-390-light-history.webp) |
| Medium | /stack, all widths; both themes | Tool labels appear small and bold rather than the live larger regular mono labels. `.tools` in `shell.css` uses label sizing and the names use `strong`. Missing artwork is a separate content gap. | [Tools](parity/diff/stack-810-light-type.webp) |
| Medium | Orbital case studies, 810; both themes | The header begins substantially higher than the reference. On Rule Engine the status is about 120 px higher. `case-study.css` applies shared padding without the live tablet offset. Title scaling itself is declared in [TOKENS.md](TOKENS.md), Mapping: text styles. | [Header](parity/diff/orbital-rule-engine-810-light-header.webp) |

The 404 panel is much shorter at 810: the live panel fills almost the entire viewport while the rebuild footer enters the fold. The shorter panel and extra Projects link are declared in [TEMPLATES.md](TEMPLATES.md), Visual comparison, but this is a departure worth reconsidering. [Panel comparison](parity/diff/404-810-light-panel.webp). PR #16 changes 404 plumbing: recheck the preview after it merges.

## Intended departures

- Headline positioning, availability and masked rows: [PLAN.md](PLAN.md), Positioning and Decisions; [DECISIONS.md](DECISIONS.md), D10 and D15.
- No booking, CV or contact form; ordinary profile links and theme control: [TEMPLATES.md](TEMPLATES.md), Reflow and interaction; [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Source selections.
- No hero effect, dock, progress or loader: [TEMPLATES.md](TEMPLATES.md), Reflow and interaction.
- Mobile project descriptions use an excerpt and disclosure; category labels add height: [TEMPLATES.md](TEMPLATES.md), Reflow and interaction. This hides information visible without interaction in the reference and is an owner taste call.
- Replacement or held Orbital media, changed gallery sequence and two-column galleries: [CASE_STUDY_TEMPLATE.md](CASE_STUDY_TEMPLATE.md), Framer comparison and Gallery; [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md), Media review. Team names are deliberately omitted: [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md), Source fields.
- Light muted text moves from 50% to 57% for contrast: [TOKENS.md](TOKENS.md), semantic colours and D14.
- The contact heading still mentions a form which was removed: [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Source selections. The preservation is accurate but confusing and should be reconsidered.

## Content gaps

- Home and /about portrait media and photo strip; home capabilities section: [TEMPLATES.md](TEMPLATES.md), Visual comparison; [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Home.
- /stack tool icons and shared profile icons: [TEMPLATES.md](TEMPLATES.md), Visual comparison; [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Source selections.
- /404 explanatory sentences: [TEMPLATES.md](TEMPLATES.md), Visual comparison.
- Orbital, Rule Engine and Design System case studies: the live Skills metadata is absent from the rebuild. The `tags` in content are shorter categories, not the live list. The template's metadata list in `src/pages/projects/[slug].astro` has no Skills entry. Tracking of the actual list is unconfirmed. [Example](parity/diff/orbital-rule-engine-390-light-skills.webp).
- Playground has no rebuilt page pending an owner decision: [PLAN.md](PLAN.md), Routes.

## Rebuild improvements

The muted light text has stronger contrast, keyboard focus has a skip link, and controls have a minimum target size ([TOKENS.md](TOKENS.md), Contrast; [TEMPLATES.md](TEMPLATES.md), Reflow and interaction). These are implementation claims, not a substitute for testing the preview.

## Capture scores

The fold pixel-match fraction is a rough structural proxy, not a semantic or design-quality score. The full-page fraction includes unmatched area and is dominated by height differences and shifting sections. Heights are CSS pixels, Framer / rebuild. A high score can consist mostly of empty background. Each capture pair was opened; the 1440 Rule Engine reference turns white below about 16,384 px and is clipped at 20,000 px, so its lower section and full-page score are unreliable.

| Route | Width | Theme | Heights | Fold | Full | Review |
|---|---:|---|---:|---:|---:|---|
| / | 1440 | dark | 11044 / 6510 | 0.931 | 0.297 | [findings](#findings) |
| / | 1440 | light | 11044 / 6510 | 0.934 | 0.322 | [findings](#findings) |
| / | 390 | dark | 10428 / 7614 | 0.881 | 0.378 | [findings](#findings) |
| / | 390 | light | 10428 / 7614 | 0.902 | 0.406 | [findings](#findings) |
| / | 810 | dark | 13536 / 10060 | 0.930 | 0.362 | [findings](#findings) |
| / | 810 | light | 13536 / 10060 | 0.940 | 0.386 | [findings](#findings) |
| /about | 1440 | dark | 4100 / 2853 | 0.629 | 0.463 | [findings](#findings) |
| /about | 1440 | light | 4100 / 2853 | 0.610 | 0.475 | [findings](#findings) |
| /about | 390 | dark | 4283 / 4053 | 0.276 | 0.584 | [findings](#findings) |
| /about | 390 | light | 4283 / 4053 | 0.211 | 0.577 | [findings](#findings) |
| /about | 810 | dark | 4354 / 3257 | 0.674 | 0.440 | [findings](#findings) |
| /about | 810 | light | 4354 / 3257 | 0.662 | 0.464 | [findings](#findings) |
| /contact | 1440 | dark | 1746 / 1347 | 0.965 | 0.570 | [findings](#findings) |
| /contact | 1440 | light | 1746 / 1347 | 0.970 | 0.572 | [findings](#findings) |
| /contact | 390 | dark | 1455 / 1354 | 0.917 | 0.841 | [findings](#findings) |
| /contact | 390 | light | 1455 / 1354 | 0.928 | 0.849 | [findings](#findings) |
| /contact | 810 | dark | 1630 / 1525 | 0.970 | 0.839 | [findings](#findings) |
| /contact | 810 | light | 1630 / 1525 | 0.984 | 0.849 | [findings](#findings) |
| /projects | 1440 | dark | 9685 / 9174 | 0.726 | 0.396 | [findings](#findings) |
| /projects | 1440 | light | 9685 / 9174 | 0.724 | 0.423 | [findings](#findings) |
| /projects | 390 | dark | 11132 / 11156 | 0.798 | 0.423 | [findings](#findings) |
| /projects | 390 | light | 11132 / 11156 | 0.734 | 0.451 | [findings](#findings) |
| /projects | 810 | dark | 16398 / 17930 | 0.819 | 0.280 | [findings](#findings) |
| /projects | 810 | light | 16398 / 17930 | 0.733 | 0.303 | [findings](#findings) |
| /404 | 1440 | dark | 900 / 1201 | 0.786 | 0.653 | [findings](#findings) |
| /404 | 1440 | light | 900 / 1201 | 0.829 | 0.621 | [findings](#findings) |
| /404 | 390 | dark | 844 / 1450 | 0.910 | 0.525 | [findings](#findings) |
| /404 | 390 | light | 844 / 1450 | 0.914 | 0.532 | [findings](#findings) |
| /404 | 810 | dark | 1080 / 1090 | 0.707 | 0.724 | [findings](#findings) |
| /404 | 810 | light | 1080 / 1090 | 0.876 | 0.867 | [findings](#findings) |
| /projects/skiller-whale | 1440 | dark | 2257 / 2307 | 0.961 | 0.916 | [findings](#findings) |
| /projects/skiller-whale | 1440 | light | 2257 / 2307 | 0.964 | 0.918 | [findings](#findings) |
| /projects/skiller-whale | 390 | dark | 1429 / 1653 | 0.938 | 0.700 | [findings](#findings) |
| /projects/skiller-whale | 390 | light | 1429 / 1653 | 0.946 | 0.705 | [findings](#findings) |
| /projects/skiller-whale | 810 | dark | 2070 / 1954 | 0.688 | 0.660 | [findings](#findings) |
| /projects/skiller-whale | 810 | light | 2070 / 1954 | 0.696 | 0.673 | [findings](#findings) |
| /stack | 1440 | dark | 2605 / 1723 | 0.851 | 0.464 | [findings](#findings) |
| /stack | 1440 | light | 2605 / 1723 | 0.839 | 0.550 | [findings](#findings) |
| /stack | 390 | dark | 6437 / 3363 | 0.855 | 0.383 | [findings](#findings) |
| /stack | 390 | light | 6437 / 3363 | 0.802 | 0.415 | [findings](#findings) |
| /stack | 810 | dark | 3545 / 2168 | 0.831 | 0.430 | [findings](#findings) |
| /stack | 810 | light | 3545 / 2168 | 0.813 | 0.488 | [findings](#findings) |
| /projects/orbital | 1440 | dark | 9659 / 7446 | 0.947 | 0.666 | [findings](#findings) |
| /projects/orbital | 1440 | light | 9659 / 7446 | 0.946 | 0.522 | [findings](#findings) |
| /projects/orbital | 390 | dark | 7861 / 5777 | 0.876 | 0.523 | [findings](#findings) |
| /projects/orbital | 390 | light | 7861 / 5777 | 0.841 | 0.417 | [findings](#findings) |
| /projects/orbital | 810 | dark | 9195 / 5994 | 0.875 | 0.537 | [findings](#findings) |
| /projects/orbital | 810 | light | 9195 / 5994 | 0.745 | 0.394 | [findings](#findings) |
| /projects/orbital-design-system | 1440 | dark | 7400 / 7080 | 0.841 | 0.700 | [findings](#findings) |
| /projects/orbital-design-system | 1440 | light | 7400 / 7080 | 0.845 | 0.646 | [findings](#findings) |
| /projects/orbital-design-system | 390 | dark | 4818 / 3494 | 0.829 | 0.526 | [findings](#findings) |
| /projects/orbital-design-system | 390 | light | 4818 / 3494 | 0.839 | 0.405 | [findings](#findings) |
| /projects/orbital-design-system | 810 | dark | 6741 / 4955 | 0.717 | 0.533 | [findings](#findings) |
| /projects/orbital-design-system | 810 | light | 6741 / 4955 | 0.653 | 0.408 | [findings](#findings) |
| /projects/orbital-rule-engine | 1440 | dark | 23621 / 9853 | 0.635 | 0.316 | [findings](#findings) |
| /projects/orbital-rule-engine | 1440 | light | 23621 / 9853 | 0.637 | 0.162 | [findings](#findings) |
| /projects/orbital-rule-engine | 390 | dark | 9931 / 8712 | 0.733 | 0.624 | [findings](#findings) |
| /projects/orbital-rule-engine | 390 | light | 9931 / 8712 | 0.699 | 0.542 | [findings](#findings) |
| /projects/orbital-rule-engine | 810 | dark | 15954 / 7194 | 0.644 | 0.302 | [findings](#findings) |
| /projects/orbital-rule-engine | 810 | light | 15954 / 7194 | 0.559 | 0.163 | [findings](#findings) |

Height differences arise from multiple changes together, not a single pixel error:

- Home: the shorter featured list, masked rows, shortened biography, missing portrait, capabilities and photo strip reduce height, while expanded history adds some. These include content gaps and the history departure above.
- Projects: changed card order and omissions, compact descriptions and the merged Skilling entry change height; grid column counts also change between widths. See [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md), Source fields and [TEMPLATES.md](TEMPLATES.md), Reflow and interaction.
- About: missing portrait and ticker shorten the page, while expanded history lengthens it. See content gaps and findings.
- Contact: the deliberately removed form shortens the page, [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Source selections.
- Stack: missing icons and replacement tiles shorten rows, [TEMPLATES.md](TEMPLATES.md), Visual comparison.
- 404: missing explanation and shorter panel change height, [TEMPLATES.md](TEMPLATES.md), Visual comparison.
- Orbital and its two deep dives: held images, missing skills, changed gallery packing and image sequence affect height. Rule Engine 1440 is additionally affected by the broken reference capture. [CASE_STUDY_TEMPLATE.md](CASE_STUDY_TEMPLATE.md), Framer comparison.
- Skiller Whale: only one source image and a short source body were available, [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md), project table; template spacing and adjacent navigation also affect height.

Not comparable: live Skilling onboarding and trader are combined into /projects/skilling; Steelhat Studio is now a card; Playground awaits a decision and /portfolio is intended to redirect ([PLAN.md](PLAN.md), Routes; [DECISIONS.md](DECISIONS.md), D1).

## Measurements and outstanding checks

Playwright computed styles on the rebuild at 390 / 810 / 1440: general page h1 26 / 34.8 / 48 px, line heights 31.2 / 41.76 / 57.6 px. Live Heading 2 in [TOKENS.md](TOKENS.md), Mapping: text styles is 26 / 36 / 48 px at these widths, line height 1.2. Case h1 is 36 / 50.4 / 72 px, line height 1.1; live Heading 2b is 36 / 40 / 72 px. Body is 18 / 25.2 px; live Body 18 is the same. Rebuild uses Open Sauce Sans and Geist Mono. Gutters are 16 / 25.6 / 40 px; the About heading is additionally capped at 600 px. The detailed h2 and metadata measurements, full gutter comparison, third-line wrap audit and all image captions still need a systematic pass.

Nav and footer appear in all captures; the current link takes the accent. Mobile uses Menu, while tablet and desktop show inline links. Live and rebuild nav order and footer treatments differ under the template decisions above. Stills do not establish menu behaviour or all wrap states. Both captured themes switch the primary backgrounds; a complete element-by-element dark audit remains outstanding.

## Method and reproduction

Reference and rebuild captures were taken on 8 December 2026 with Chromium, DPR 1, three widths and two themes. Rebuild is the static build at 87fb1ff. Private comparison sheets place Framer on the left and rebuild on the right. Home images remain private. Capture now handles the root theme background and both local storage keys; compare counts unmatched full-page area once. Public fold export has been skipped pending individual image clearance against the withheld-media rule. A previously pushed badge crop contained a withheld thumbnail and has been removed from the current branch; it remains in the already-pushed commit history and requires repository-owner remediation.

```sh
cd apps/site
npm ci
npm run build
node --input-type=module -e 'import {serveBuild} from "./scripts/lighthouse.mjs"; import {resolve} from "node:path"; const s=await serveBuild(resolve("dist")); console.log(s.origin);'
# Leave the server running; use its printed origin in a second terminal.
cd ../../scripts/parity
npm ci
npm run typecheck
npx tsx capture.ts --base <local-origin> --label rebuild --only home --only projects --only about --only contact --only stack --only 404 --only projects/orbital --only projects/orbital-rule-engine --only projects/orbital-design-system --only projects/skiller-whale
npx tsx compare.ts framer rebuild
```

On the preview, check hover and focus, theme toggle and persistence, scrolling, reduced motion, video playback and font loading flash. Review the damaged reference section and unresolved checks above before treating this as a completed acceptance review.
