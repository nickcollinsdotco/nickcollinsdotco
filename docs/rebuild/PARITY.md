# Parity report: rebuild against the live site

**Ready for the preview acceptance gate.** No high or medium defects remain.
Nothing must land first. Five low differences are listed below and can wait for the bake-off.
Owner's calls: the three reversals in D16, mono or sans meta labels on case studies, the 404 panel height at desktop, and the content gaps that need a schema field.

Captures: live site and rebuild on 8 December 2026, ten routes, three widths (390, 810, 1440), both themes, fold and full page: 60 sets. Rebuild captured from `rebuild/integration` after the fix round. Every pair was opened by the orchestrator; the audits below were measured on the same build.

## Remaining differences

| ID | Severity | Set | Difference and cause | Evidence |
|---|---|---|---|---|
| L1 | Low | Home at 810, /about at 390; both themes | Long roles and organisation names take two lines inside a history card ("Product Design / Art Director", "Gaming Innovation Group (GiG)", "Universidad Complutense de Madrid"). The date column in `.history summary` (`shell.css`) does not shrink or drop below. No label reaches a third line. | [History](parity/diff/home-810-light-history-wrap.webp) |
| L2 | Low | /404 at 1440; both themes | The panel is 740 px tall against live's 603 px. `.missing` in `shell.css` fills the viewport at every width; live stops short at desktop. At 390 and 810 both fill the viewport. | [Panel](parity/diff/404-1440-light-panel.webp) |
| L3 | Low | /about at 1440; both themes | The heading starts about 40 px higher than live (ink top 205 against 240). Live aligns it with the portrait column, which the rebuild does not have yet. `.body-page` padding in `shell.css`. | [Heading](parity/diff/about-1440-light-heading.webp) |
| L4 | Low | Case studies at 810; both themes | Live places the header by title length (pill top between 427 and 511 px across the four studies); the rebuild is fixed at 440 px. Orbital and Rule Engine match within 2 px; Design System sits 71 px high, Skiller Whale 13 px low. `.study-header` in `case-study.css`. | [Header](parity/diff/orbital-design-system-810-light-header.webp) |
| L5 | Low | Case studies at 810; both themes | The summary under the title runs the full column (about 750 px) where live caps it near 500 px. `.study-heading > p` in `case-study.css`. | [Header](parity/diff/orbital-design-system-810-light-header.webp) |

## Fixed since the first pass

Each was rechecked on the new captures.

- Card status dot: present on every card, accent colour, both themes.
- Brand link: text colour on every page, muted role beside it.
- Card pill: 16 px mono on a translucent surface, inset from the thumbnail corner as live.
- Card text: regular-weight title, muted summary, full summary at every width. The excerpt and popover are gone.
- /projects heading: breaks after "represent my" at 810 and 1440; three lines at 390. Block height within 2 px of live at all three widths.
- /about: heading on two lines at 810 and three at 1440; prose in the secondary colour with the last paragraph in full text colour; section headings muted under a rule.
- History: native disclosure cards, first open on a filled surface, on home and /about.
- Home: About and Work Experience in the live two-column pattern; side-project rows on one line; More Projects button; hero sized to content.
- /stack: regular mono names, outlined category pills, neutral surface, 2, 4 and 6 columns.
- Case-study header: muted summary, live pill size, 810 offset (see L4 for what remains).
- /404: full-height panel, both sentences, Back Home.
- Page-top offsets, heading ink top in px, live / rebuild: /projects at 390 204 / 205; /contact at 390 244 / 245; /stack 165, 167, 170 / 165, 165, 168; /about at 810 157 / 165.

## Audits

### Type

Computed on the rebuild with Playwright; live values are the Framer text styles recorded in [TOKENS.md](TOKENS.md) (Type, and Mapping: text styles), cross-checked by measuring heading block heights on both sets of captures. Sizes in px at 390 / 810 / 1440.

| Element | Rebuild size | Line height | Weight | Against live |
|---|---|---|---|---|
| Page heading (`h1` on listing and body pages) | 26 / 34.8 / 48 | 1.2 | 500 | Live steps 26 / 36 / 48. Block heights match within 2 px at every width. |
| Case-study title | 36 / 50.4 / 72 | 1.1 | 500 | Live 36 / 40 / 72. The 810 value is the declared fluid scale. |
| Section heading on home | 26 / 34.8 / 48 | 1.2 | 500 | Matches the page heading style as live. |
| Section heading on /about and case studies | 24 / 27.2 / 32 | 1.2 | 500 | Live 24 / 24 / 32. Fluid at 810 (declared). |
| Lead and case-study summary | 18 / 20.4 / 24 | 1.2 | 400 | Live 18 / 20 / 24. |
| Running text | 18 / 18 / 18 | 1.4 | 400 | Matches. |
| Card title, history title | 16 / 17.6 / 20 | 1.2 to 1.4 | 400 | Live 16 / 18 / 20. |
| Card summary, nav and footer links | 14 / 14.8 / 16 | 1.4 | 400 | Live 14 / 14 / 16. |
| Card pill | 16 / 16 / 16 mono, uppercase | 1.2 | 400 | Matches the live badge as measured in the fix round (111 by 43 px). |
| Row and header pills, dates | 12 / 12 / 12 mono, uppercase | 1.4 | 400 | Matches. |
| Case-study meta labels | 14 / 14 / 14 mono, uppercase | 1.3 | 400 | Live uses 14 px muted sans. Owner's call, listed in TOKENS.md, Open questions for the owner. |
| Tool name on /stack | 20 / 20 / 20 mono, uppercase | 1.4 | 400 | Matches the live label. |
| 404 numeral | 120 / 192 / 300 | 1 | 500 | Live 120 / 200 / 300. |

No element differs from live by more than 1 px in size at 390 or 1440. At 810 the fluid scale differs from Framer's fixed tablet step by up to 10 px on the case-study title and 3 px on section headings; both are declared. Live body-text sizes were taken from the recorded styles, not re-measured pixel by pixel.

### Layout

Measured in the DOM on the rebuild and by first and last content pixel on the live captures.

| Measure | 390 | 810 | 1440 |
|---|---|---|---|
| Page gutter, live / rebuild | 16 / 16 | 24 / 26 | 40 / 40 |
| Content width, rebuild | 358 | 759 | 1,360 |
| Project grid columns, live / rebuild | 1 / 1 | 1 / 1 | 2 / 2 |
| Project card width and gap, rebuild | 358 | 759 | 672, gap 16 |
| First card top, live / rebuild | 318 / 334 | 326 / 324 | 355 / 355 |
| Stack columns, live / rebuild | 2 / 2 | 4 / 4 | 6 / 6 |
| Home section split (left column, gap) | stacked | 2 columns | 660 and 40, as live |

No delta over 4 px except the first card at 390, which sits 16 px lower because the heading-to-grid gap is one step larger than live.

### Wraps and overflow

Checked at 1440, 810 and 390, and at 720, 405 and 320 as the 200% zoom equivalents, on eleven routes.

- No horizontal overflow on any route at any of the six widths.
- No third-line wrap in the brand, nav links, pills, card titles, category labels, dates, buttons, footer links, tool names or meta labels. All stay on one line.
- History titles are the only labels that take a second line (L1).

### Dark theme

Every route was compared at 1440 and 390. Background, text, muted text, accent (yellow in dark), pills, card pills, history cards, the Stack surface, the 404 panel and the footer all switch and match live. No element fails to switch. The only theme-specific item is the masked side-project row, which renders as a solid bar in the text colour in both themes; how masked rows look is part of the pending stealth decision (D9), not a parity defect.

## Intended departures

- New positioning line, availability line and nav without the booking link, CV link or social icons: [PLAN.md](PLAN.md), Positioning; [TEMPLATES.md](TEMPLATES.md), Reflow and interaction.
- Hero without the canvas effect, sized to its content; full card summaries; 404 panel restored: [DECISIONS.md](DECISIONS.md), D16.
- Category label under card titles: [TEMPLATES.md](TEMPLATES.md), Visual comparison.
- No contact form: [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Source selections and omissions.
- Replacement or held Orbital images, changed gallery order, two-column galleries, no team names: [CASE_STUDY_TEMPLATE.md](CASE_STUDY_TEMPLATE.md), Framer comparison; [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md), Media review and Source fields; D15.
- Light-mode muted text at 57%: [DECISIONS.md](DECISIONS.md), D14.
- Fluid type between 390 and 1440: [TOKENS.md](TOKENS.md), Type.
- Cards in place of pages for most projects, and the two Skilling pages as one study: [DECISIONS.md](DECISIONS.md), D1; [PLAN.md](PLAN.md), Routes (Framer).
- 404 with a Projects link and a nearest-match suggestion: [PLUMBING.md](PLUMBING.md), Files and routing.

### Undeclared, for the owner to accept or reject

- /404 carries the site footer; live's 404 has none.
- Footer: text links for the four profiles where live has icons; the email address where live says "Get in touch"; "Back to top" where live has the mark; no copyright year.
- The contact heading still says "If you prefer not to fill out forms" although the form is gone.

## Content gaps

| Gap | Tracked |
|---|---|
| Portrait: avatar on home, portrait video on /about | [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Source selections and omissions |
| Photo strip and "What I'm known for" on home | [MIGRATION_PAGES.md](MIGRATION_PAGES.md), Home and About; Owner choices |
| Home About paragraphs and photo (the teaser shows the summary line) | [TEMPLATES.md](TEMPLATES.md), Visual comparison |
| Hero canvas effect | STATUS.md, waits on `FX_ASCII.md` |
| Tool icons on /stack | STATUS.md, Needs Nick 2h (schema field) |
| Company logos in history cards | STATUS.md, Needs Nick 2h (schema field) |
| Skills list on the three Orbital studies | STATUS.md, Needs Nick 2h (schema field) |
| Date-range label on /projects and Recent Projects | Untracked. Live shows "2021-2026" as static text |
| Side projects beyond the one public row | [DECISIONS.md](DECISIONS.md), D13 and D9 |
| /playground | [DECISIONS.md](DECISIONS.md), D13 |
| CV download | STATUS.md, Needs Nick 2c |
| `instaslots` card and twelve withheld screenshots | [DECISIONS.md](DECISIONS.md), D15; [MIGRATION_PROJECTS.md](MIGRATION_PROJECTS.md), Media review |

## Height differences

- **/**: live is 3,600 to 4,900 px taller: hero effect, nine more side-project rows, five About paragraphs with a photo, capabilities list, photo strip.
- **/projects**: within 6% at 390 and 1440. At 810 the rebuild is 1,532 px taller from the category line on 25 single-column cards.
- **/about**: live is 1,200 to 1,700 px taller: portrait video and photo ticker.
- **/contact**: live is 100 to 400 px taller: the contact form.
- **/stack**: live is 900 to 3,000 px taller: an icon in each of 42 tiles.
- **/404**: the rebuild is about 450 to 510 px taller: it has the footer.
- **Orbital studies**: live is 300 to 8,600 px taller: single-column galleries and the held images. Rule Engine at 1440 is cut at the 20,000 px cap and blank below about 16,384 px on the live side, so its full-page score means little.
- **Skiller Whale**: within 230 px at every width.

## Capture scores

Fold and Full are the share of matching pixels (pixelmatch, threshold 0.1). They are a rough structural signal: one shifted block lowers everything beneath it, and area present on one side only counts as different. Heights are CSS px, live / rebuild.

| Route | Width | Theme | Heights | Fold | Full | Review |
|---|---:|---|---:|---:|---:|---|
| / | 390 | light | 10,428 / 6,835 | 0.902 | 0.317 | Greeting, lead and availability rule stack as live. No avatar or hero effect; hero sized to content (D16). One public side-project row and one masked row against live's ten. Cards, pills and history match. |
| / | 390 | dark | 10,428 / 6,835 | 0.883 | 0.291 | As light. No theme-only difference. |
| / | 810 | light | 13,536 / 9,298 | 0.836 | 0.297 | Hero split matches bar the missing avatar and effect. About and Work Experience sit in the live two-column pattern. History: L1 wraps. About teaser is one line against live's five paragraphs and photo. |
| / | 810 | dark | 13,536 / 9,298 | 0.899 | 0.264 | As light. No theme-only difference. |
| / | 1440 | light | 11,044 / 6,156 | 0.931 | 0.274 | Shell, hero text, card grid, pills, More Projects, section pattern and footer grid match. Missing: avatar, hero effect, nine side-project rows, About paragraphs and photo, capabilities list, photo strip, CV button. |
| / | 1440 | dark | 11,044 / 6,156 | 0.924 | 0.242 | As light. No theme-only difference. |
| /projects | 390 | light | 11,132 / 10,793 | 0.786 | 0.442 | Heading, single column, pill and full summaries match. Category line adds about 20 px per card (declared). |
| /projects | 390 | dark | 11,132 / 10,793 | 0.838 | 0.423 | As light. No theme-only difference. |
| /projects | 810 | light | 16,398 / 17,930 | 0.733 | 0.302 | Heading breaks after "represent my" as live. Single column as live. Category line makes the page 1,532 px taller. |
| /projects | 810 | dark | 16,398 / 17,930 | 0.822 | 0.280 | As light. No theme-only difference. |
| /projects | 1440 | light | 9,685 / 9,174 | 0.733 | 0.424 | Heading, two-column grid, gaps and pill match within 2 px. No date-range label. Three Orbital thumbnails are replacements. 25 cards against live's 28. |
| /projects | 1440 | dark | 9,685 / 9,174 | 0.735 | 0.397 | As light. No theme-only difference. |
| /about | 390 | light | 4,283 / 3,074 | 0.208 | 0.390 | Live opens with the full-width portrait video; the rebuild opens with the heading (content gap). Prose, section headings and history cards match. L1 wraps on two cards. |
| /about | 390 | dark | 4,283 / 3,074 | 0.277 | 0.344 | As light. No theme-only difference. |
| /about | 810 | light | 4,354 / 2,681 | 0.664 | 0.344 | Heading on two lines, prose colour and measure, email, section rule and muted headings match. No portrait below the prose. |
| /about | 810 | dark | 4,354 / 2,681 | 0.668 | 0.315 | As light. No theme-only difference. |
| /about | 1440 | light | 4,100 / 2,821 | 0.609 | 0.471 | Heading on three lines in the left half as live, but 40 px higher (L3). Right half is empty where the portrait is. History cards match less the logos. |
| /about | 1440 | dark | 4,100 / 2,821 | 0.627 | 0.414 | As light. No theme-only difference. |
| /contact | 390 | light | 1,455 / 1,354 | 0.937 | 0.855 | Heading and email match within 2 px. No form (declared), so the page is shorter. |
| /contact | 390 | dark | 1,455 / 1,354 | 0.928 | 0.848 | As light. No theme-only difference. |
| /contact | 810 | light | 1,630 / 1,525 | 0.984 | 0.849 | Heading and email match within 2 px. No form (declared), so the page is shorter. |
| /contact | 810 | dark | 1,630 / 1,525 | 0.970 | 0.839 | As light. No theme-only difference. |
| /contact | 1440 | light | 1,746 / 1,347 | 0.970 | 0.572 | Heading and email match within 2 px. No form (declared), so the page is shorter. |
| /contact | 1440 | dark | 1,746 / 1,347 | 0.965 | 0.570 | As light. No theme-only difference. |
| /stack | 390 | light | 6,437 / 3,397 | 0.794 | 0.415 | Two per row as live. Heading takes three lines against live's four. No icons, so each row is about 120 px shorter. |
| /stack | 390 | dark | 6,437 / 3,397 | 0.844 | 0.382 | As light. No theme-only difference. |
| /stack | 810 | light | 3,545 / 2,146 | 0.812 | 0.483 | Four per row as live; names and category pills match. No icons. |
| /stack | 810 | dark | 3,545 / 2,146 | 0.834 | 0.426 | As light. No theme-only difference. |
| /stack | 1440 | light | 2,605 / 1,694 | 0.841 | 0.543 | Six per row as live; heading break, names and category pills match. No icons. |
| /stack | 1440 | dark | 2,605 / 1,694 | 0.856 | 0.456 | As light. No theme-only difference. |
| /404 | 390 | light | 844 / 1,354 | 0.967 | 0.603 | Panel fills the viewport as live; numeral, both sentences and Back Home match. Adds the Projects link, the suggestion and the site footer. |
| /404 | 390 | dark | 844 / 1,354 | 0.963 | 0.600 | As light. No theme-only difference. |
| /404 | 810 | light | 1,080 / 1,525 | 0.979 | 0.694 | Panel fills the viewport as live. Adds the Projects link, the suggestion and the site footer. |
| /404 | 810 | dark | 1,080 / 1,525 | 0.972 | 0.687 | As light. No theme-only difference. |
| /404 | 1440 | light | 900 / 1,347 | 0.943 | 0.630 | Panel is 740 px tall against live's 603 px (L2). Fill colour identical. Adds the Projects link, the suggestion and the site footer. |
| /404 | 1440 | dark | 900 / 1,347 | 0.900 | 0.629 | As light. No theme-only difference. |
| /projects/orbital | 390 | light | 7,861 / 5,779 | 0.848 | 0.420 | Pill, title and summary sit where live puts them. Lead image and galleries differ as declared. Meta labels are mono (taste call). No Skills list. |
| /projects/orbital | 390 | dark | 7,861 / 5,779 | 0.886 | 0.526 | As light. No theme-only difference. |
| /projects/orbital | 810 | light | 9,195 / 6,116 | 0.929 | 0.436 | Header matches bar L4 and L5; title 50 px against live 40 px (declared). Lead image and galleries differ as declared. No Skills list. |
| /projects/orbital | 810 | dark | 9,195 / 6,116 | 0.939 | 0.562 | As light. No theme-only difference. |
| /projects/orbital | 1440 | light | 9,659 / 7,448 | 0.950 | 0.522 | Pill, title and summary sit where live puts them. Lead image and galleries differ as declared. Meta labels are mono (taste call). No Skills list. |
| /projects/orbital | 1440 | dark | 9,659 / 7,448 | 0.948 | 0.666 | As light. No theme-only difference. |
| /projects/orbital-rule-engine | 390 | light | 9,931 / 8,714 | 0.709 | 0.543 | Pill, title and summary sit where live puts them. Lead image and galleries differ as declared. Meta labels are mono (taste call). No Skills list. |
| /projects/orbital-rule-engine | 390 | dark | 9,931 / 8,714 | 0.744 | 0.625 | As light. No theme-only difference. |
| /projects/orbital-rule-engine | 810 | light | 15,954 / 7,317 | 0.663 | 0.184 | Header matches bar L4 and L5; title 50 px against live 40 px (declared). Lead image and galleries differ as declared. No Skills list. |
| /projects/orbital-rule-engine | 810 | dark | 15,954 / 7,317 | 0.693 | 0.307 | As light. No theme-only difference. |
| /projects/orbital-rule-engine | 1440 | light | 23,621 / 9,856 | 0.640 | 0.162 | Pill, title and summary sit where live puts them. Lead image and galleries differ as declared. Meta labels are mono (taste call). No Skills list. Live capture is unreliable below 16,384 px. |
| /projects/orbital-rule-engine | 1440 | dark | 23,621 / 9,856 | 0.638 | 0.316 | As light. No theme-only difference. |
| /projects/orbital-design-system | 390 | light | 4,818 / 3,497 | 0.853 | 0.408 | Pill, title and summary sit where live puts them. Lead image and galleries differ as declared. Meta labels are mono (taste call). No Skills list. |
| /projects/orbital-design-system | 390 | dark | 4,818 / 3,497 | 0.844 | 0.528 | As light. No theme-only difference. |
| /projects/orbital-design-system | 810 | light | 6,741 / 5,077 | 0.777 | 0.447 | Header matches bar L4 and L5; title 50 px against live 40 px (declared). Lead image and galleries differ as declared. No Skills list. Header starts 71 px above live. |
| /projects/orbital-design-system | 810 | dark | 6,741 / 5,077 | 0.783 | 0.548 | As light. No theme-only difference. |
| /projects/orbital-design-system | 1440 | light | 7,400 / 7,082 | 0.846 | 0.647 | Pill, title and summary sit where live puts them. Lead image and galleries differ as declared. Meta labels are mono (taste call). No Skills list. |
| /projects/orbital-design-system | 1440 | dark | 7,400 / 7,082 | 0.843 | 0.701 | As light. No theme-only difference. |
| /projects/skiller-whale | 390 | light | 1,429 / 1,655 | 0.937 | 0.699 | Closest match of the set: pill, title, summary and lead image align. |
| /projects/skiller-whale | 390 | dark | 1,429 / 1,655 | 0.931 | 0.694 | As light. No theme-only difference. |
| /projects/skiller-whale | 810 | light | 2,070 / 2,077 | 0.928 | 0.932 | Closest match of the set. Summary runs wider than live (L5). |
| /projects/skiller-whale | 810 | dark | 2,070 / 2,077 | 0.925 | 0.929 | As light. No theme-only difference. |
| /projects/skiller-whale | 1440 | light | 2,257 / 2,310 | 0.978 | 0.930 | Closest match of the set: pill, title, summary and lead image align. |
| /projects/skiller-whale | 1440 | dark | 2,257 / 2,310 | 0.975 | 0.928 | As light. No theme-only difference. |

## Method

Live captures: the harness in `scripts/parity`, 8 December 2026. Rebuild: static build served locally, same harness, same widths and themes, DPR 1, lazy media scrolled into view before each full-page shot (0 of 60 captures reported unloaded media or errors). Comparison: `npx tsx compare.ts framer rebuild`. Audits: Playwright computed styles and layout boxes on the built site; pixel measurement of first content rows on the fold captures. Full captures stay outside the repository; the crops here show public page furniture only.

Recheck on the deployed preview: /404 status and suggestion at the edge, and the theme switch under the delivered CSP ([PLUMBING.md](PLUMBING.md), Verify on the preview).
