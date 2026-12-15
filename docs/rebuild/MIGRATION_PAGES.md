# Static page migration

The December 2026 Framer captures at 390, 810 and 1440 pixels determine which variants supply the page copy and the order of the rows. The importer selects reviewed node IDs. The shared footer's four HTTPS addresses were checked against the public Stack page anchors. The tool cards have no destination anchors.

| Content file | Imported content | Keystatic Copy entry and Save without editing |
| --- | --- | --- |
| `pages/about/index.mdx` | Introductory heading, four biography paragraphs, email label and link, two history headings | Byte-identical |
| `pages/contact/index.mdx` | One heading and one email link | Byte-identical |
| `pages/stack/index.mdx` | One introductory heading | Byte-identical |
| `experience.json` | Six jobs and two education entries, seven summaries and seven logos | Byte-identical |
| `stack.json` | 42 tools in grid reading order, each with an icon and category note | Byte-identical |
| `site.json` | Seven top-level fields, including four footer profile links | Byte-identical |

Each page summary reuses its opening heading. The About and Stack templates can read their rows from the singletons. The biography keeps the live paragraph breaks, emphasis and punctuation. The education summaries correct both misspellings of “Political”. Keystatic escapes the literal brackets around “at” and “dot” in the About email link label. The importer now emits those escapes.

## Home and About

The first row records Tradeify, Design Engineer, from November 2026 to present. There is no approved summary or exported logo for this role. Armstrong Operations ends in December 2025 (D20). The singleton records the quarters and the template shows years. Only rows with summaries expand. The first such work row opens by default and education starts closed.

The seven original rows use their published logos. On narrow cards the date moves below the organisation and the logo disappears, as on the live phone layout. At desktop width the About headings sit beside their cards.

Home also has a “What I'm known for” section. Its eight labels in export order are Product Design, Product Strategy, Design Tokens, Design Systems, User Interfaces (UI), User Experience (UX), User Research and High Fidelity Prototyping. There is no home page entry in this migration and none of these is a section on About. To make the list editable in site settings, the smallest change would be one ordered text array, `site.knownFor`, in Zod and Keystatic. The rest of Home stays outside this import.

## Source selections and omissions

- **About.** The visible email caption uses the original obfuscated address. Alternate biographies, location and nationality labels, scroll prompts, effects, portrait video and photo ticker are outside the visible prose at the selected desktop breakpoint or outside the copy migration. The hidden accordions contain template text, longer work summaries, placeholder dates and a third school. The captures show two schools. No referee or testimonial section appears in the selected copy.
- **Contact.** The heading keeps the email invitation and drops the clause about forms. The form, sample contact details, example name in the name field, project type and budget choices, template phone link, editor instructions, status labels and dated availability were omitted under the email-only decision.
- **Stack.** Unity and Brackets occur in the export but never appear in the captured grid. The template contact form, its budget, availability message and phone link are omitted. All 42 captured tools show an icon. Each icon sits between its tool name and category. Dropbox appears only as a tool with the note “Storage”.
- **Shared navigation and footer.** The four profile destinations appear once in site settings. Shared route links, navigation labels, theme switcher, decorative marks and copyright belong to the templates. The booking action is dropped. Neither CV share address nor a PDF is included.
- **Site settings.** The Framer project name, publish information, custom code and analytics are editor or deployment settings. The public name comes from the live title. The nav says “Product Design”, the live title says “Product Designer” and the About biography describes a product designer. The scaffold's “Design engineer” and “Design systems and rule-driven product UX” remain pending owner review. The live meta description fits in full. Repeated title suffixes and shared descriptions were omitted from page-level SEO overrides.
- **Availability.** The approved “Senior Design Engineer @ Tradeify · Open to conversations” replaces the October and January 2026 variants.

## Owner choices

1. Keep the approved design engineer headline and subline or restore the live product designer positioning?
2. Keep “What I'm known for” as home template copy or approve an editable list in site settings?

## Reproduction

Run `npm ci` in `apps/site`, then `node scripts/migrate/import/pages.mjs` from the repository root with the private export available through the shared helper. The importer reads the asset index beside the export, verifies the PNG digests and writes the reviewed rows to Keystatic’s slug-based paths, `experience/items/<id>/logo.png` and `stack/items/<id>/icon.png`. The two singleton files and Contact have checksums in `reviewed-copy.json`. Review changes to their generated contents before updating those checksums. The importer never needs the home table. Run `npm run check`, `npm run build` and `npm test` in the app. The existing real-build test validates the collections through Astro. The importer test uses synthetic nodes and runs without the private export.

For the six editor checks, install Playwright Chromium and run `node --test tests/pages.test.mjs` in the app with `PAGES_ROUNDTRIP=1`. Each check reads Keystatic's serialised entry, compares it with the file, clicks Save and checks the bytes on disk.
