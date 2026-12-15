# Decisions and disagreements

Newest first. Anything touching hosting, the lab, the schema, privacy or stealth content is marked **ASK** and waits for Nick. Everything else is logged and work continues.

## 2026-12-15

Nick answered the Gate A questions in another thread and the answers were relayed. I read Nick's own messages there before acting on them.

### D22 · No CV on the site (Nick)
Nick isn't looking for a job, so the CV comes off. No `/cv.pdf` route, file or link, and no CV link in this repo. `/cv.pdf` is an ordinary 404. Nick keeps the PDF privately. This replaces the plan's "pick one and self-host it".

### D21 · Project accounts and models (Nick)
This project runs on Nick's Personal Claude account and the Nco Codex account. The TDFY accounts are no longer used for it. Where `PLAN.md` assigns Fable 5.2, Opus 5.5 does the work, including orchestration. Fable was also a bake-off contestant. Whether it still competes is undecided and goes to Nick with the bake-off brief.

### D20 · Content and URL answers (Nick)
- **Redirects:** small project pages go to their cards, `steelhat-studio` and `vincent-demonchaux` included. `orbital-copy` and `orbital-long` go to `/projects/orbital`. `/projects/tradeify` stays a 404.
- **Cards:** `armstrong-operations`, `skilling-design-system`, `skilling-rebrand`, `dreamz`, `pirateplay` and `winny` stay. Template placeholder clients and suspect dates come off. `instaslots` is dropped and its URL goes to `/projects`.
- **Work history:** Armstrong ends December 2025. Tradeify is added as Design Engineer, November 2026 to present. Orbital's timeline ends 2025-Q4. This replaces "Tradeify work is not on the site" for the work-history row only. No Tradeify project or screens.
- **Orbital v0:** shipped, Design Lead, thumbnail unchanged, "150+ tools" can be published. Sentences the sources don't back are softened. Nick reads it on the preview before launch. The other four drafts can start.
- **Playground:** the 11 items Framer marks Hidden stay private. Filter on that field, because the contact sheet ticks every box by default.
- **Kept as built:** the taste calls in D14 and D16, the footer, the 404 page. The INFO pill is hidden and its data stays. The old crop in PR #17's branch history stays. The 12 withheld screenshots stay out.
- **Merging:** reviewed PRs may merge into `rebuild/integration`. Never `main`.

### D19 · Stealth names are public, descriptions are not (Nick; settles D9 and D7)
Nick approved this after a summary that said it can't be undone, and it matches Nick's own entry of 8 December. Product Kernel and Autónomo Tax OS are ordinary side projects now: their one-liners have been in `framer/LabsList.tsx` on public `main` since October. Task Arena is the only stealth row. Its name shows, with "Under wraps" where a one-liner would be. The content schema rejects a one-liner or URL on a stealth row, and the commit guard now holds description phrases instead of names. Codenames S1 to S3 are retired. The live preview image for Task Arena isn't migrated, since a picture can say what a product is.

### D18 · D13 approved, with three optional fields (Nick)
PR #8 merged. Lab entry is `{ type, target }`, playground media is `{ src, video? }`, and side projects are two files. Stack items gain `icon`, experience items gain `logo`, projects gain `skills`. The round trip passes: a no-op save is byte-identical on all 32 content files. Its behaviour checks now run on `tests/fixtures/`, so real content can change without breaking them.

## 2026-12-08

### D17 · The orchestrator finished the parity report
PLAN.md routes parity QA to Terra for fresh eyes. Terra ran three passes and each stopped short: scores without review, then six defects without the audits, then no report. Rather than a fourth pass, I reviewed the capture pairs, ran the type, layout, wrap and dark-theme audits and wrote `PARITY.md` myself, keeping Terra's harness fixes and its six findings (all confirmed and fixed). The model was available, so this is not the no-substitution rule; it does lose the independent reviewer, which is why the report says who looked. **Nick can ask for an independent pass before Gate A.**

### D16 · Parity fix round overrides three template departures
The Templates work declared three departures from the live site that I've reversed after reviewing the capture pairs, because Gate A is a parity gate and each one read as a regression: project cards truncated the summary at 60 characters behind a popover (now the full summary at every width, as live); the 404 panel was shortened and lost its two sentences (restored); the home hero kept a viewport-height area for an effect that isn't built (sized to content until `FX_ASCII.md` arrives). The category label on cards stays as declared. **Taste: Nick can veto any of the three.**

### D15 · Nick: keep all nine flagged project images (2026-12-08)
An independent review of the 58 images in the projects migration flagged nine that show a person's name or an "internal" label, and one with ID-document thumbnails too small to read. Nick's answer: keep them all. PR #12 merged as it was. The 12 screenshots the importer itself withheld, and the `instaslots` card, stay out until Nick supplies cleared versions or says otherwise. The per-image list stays private.

### D14 · Muted text is 57% in light mode, not Framer's 50% (Nick can veto)
Framer's muted text is the text colour at 50% in both themes. In light mode that is 3.98:1 on white, which fails WCAG AA for small text such as nav links, and the quality bar is zero axe violations. Light mode is now 57% (5.10:1 on white, 4.62 on the footer panel, 4.81 on fills). Dark stays at 50% (5.28:1). It is the smallest change that passes and is one line in `tokens.css`. The alternative is to keep 50% and allow muted only on large text, which changes the nav instead. Opus's other four token questions are taste calls and wait for Gate A (`TOKENS.md`, last section).

### D13 · Keystatic can't edit the three unions; proposed union-free shapes (approved, D18)
The first round trip failed before the scaffold was built. Keystatic 0.6.10's conditional field stores a union as `{ discriminant, value }`, so it can't open the flat files the schema describes, and its own saved form either fails Zod or, in aggregate JSON, hides the `id` so Astro drops the row and still exits 0. Three shapes are affected: side projects (`redacted`), the lab `entry` and playground `media`. Projects, pages, site, experience and stack are not.

Options: (a) reshape the three so no union is needed; (b) keep the wrapper on disk and unwrap it in the schema; (c) write custom Keystatic fields; (d) change editor. Sol recommended (d). I recommend (a): it's the smallest change, keeps every check, and adds no code to maintain.

- **Lab entry:** `{ type, target }`. Each branch only ever held one string.
- **Playground media:** `{ src, video? }`. Every item has a still; for a video it's the poster.
- **Side projects:** two files. `side-projects.json` holds public rows. `stealth-projects.json` holds masked rows and has no field that could carry a name, URL or description. A helper merges them by `order`. This is stricter than the union: the privacy rule becomes the file's shape.

Run 2 builds the scaffold and the Orbital round trip on the locked schema (branch A), and proves these shapes on a stacked draft branch (B). **B doesn't merge until Nick says yes.** Bulk migration of projects can start once A passes; playground, labs and side projects wait for the answer.

Also decided, not an ASK: the schema may normalise what Keystatic writes for an empty optional field (`""`, `null`) to `undefined`. Parsed types don't change. The aggregate parser fails the build on a missing or duplicate `id`.

### D12 · Redirect and routing settings, from Sol's review of the redirect map
Sol confirmed the 46 rows and found three blockers, now being fixed in PR #5.
- **Status codes.** 308 for permanent moves in production, matching what Framer serves today for `/invoice` and the apex. On the Gate A preview, moves that still need Nick's confirmation answer 307, so nothing is cached as permanent while it can change.
- **Trailing slashes.** Cloudflare `html_handling: "drop-trailing-slash"`; Astro `trailingSlash: "never"` with `build.format: "file"`. Framer answers `/about/` with a 308, and Cloudflare's automatic redirect is a 307, so each known page and redirect source gets an explicit slash alias. Aliases of moved URLs go straight to the final destination.
- **`/404` must answer 404.** With a root `404.html`, Cloudflare serves the literal path `/404` with a 200. The fix is an exact rewrite of `/404` and `/404.html` to a reserved path that never exists, which makes Cloudflare serve the 404 page with a 404 status. Reproduced against Cloudflare's source, not yet on a deployment: GET and HEAD are checked on the preview before Gate A.
- **`/robots.txt` and `/sitemap.xml` keep their URLs.** The generated sitemap index is published at `/sitemap.xml`. Non-production hosts disallow everything.
- Card redirects to `/projects#<slug>` are supported by `_redirects` (fragments are allowed in destinations). 25 rules before aliases, against a limit of 2,000.

### D11 · Schemas locked, with these differences from PLAN.md's sketch (Nick can veto)
`apps/site/src/content/schema.ts`. Written against Astro 7.4 (Zod 4), Keystatic core 0.6.10 and `@keystatic/astro` 6.0.0, which declares Astro 5–7 as peers. Differences, each forced by the tools or by accessibility:
- **Slug.** For MDX collections the file name is the slug; there's no `slug` field to drift. For the aggregate JSON files the key is `id`, because Astro's file loader requires that name.
- **Aggregate files are `{ "items": [...] }`**, the shape a Keystatic singleton writes. The round trip confirms it.
- **Case-study role is `study`** (`overview` / `deep-dive` / `standalone`) and a deep dive's parent is `overview`. `role` stays Nick's role on the project, as in PLAN.md.
- **Added:** `alt` on playground items (axe needs it), `seo` overrides, and three small files PLAN.md implies but doesn't name: `site.json` (the single Availability field, headline, sub-line), `experience.json` (work and education on /about) and `stack.json`.
- **Stealth rows are a strict union.** A redacted row has a codename, a mask and a status, and the build fails if it carries a `name`, `url` or `oneLiner`. If D9 is confirmed this loosens to allow a name.
- **`team` is free text for roles and head counts.** The schema can't detect a person's name, so the migration drops Framer's Team field and reviews catch the rest.
- **`shared`** isn't defined here. It's private-repo content and is specified in Phase 5.
- **MDX bodies contain only registered components, no `import` lines and no raw HTML.** Keystatic rejects both. Components reach the body through the renderer.
- The image-reference mechanism for JSON collections (Astro's `image()` helper against a file-loader collection and Keystatic's stored paths) is the one open point. The round trip settles it; field names don't change either way.

### D10 · Images in Git, normalised; video and GIFs handled separately
The public image set is 253 originals, 168 MB: case studies 12 MB, other projects 23 MB, playground 132 MB. Of the playground weight, 108 MB is 10 animated GIFs and 75 MB is images over 2,400 px.
- Case-study and card images go into Git as they are, next to their MDX, as PLAN.md says.
- Playground images are normalised at migration: long edge capped at 2,400 px and re-encoded. Originals stay in `MIGRATE_OUT`.
- The 10 animated GIFs become muted, looping video with a poster, under the same "posters only until play" rule as video.
- Video (6 files, 83 MB, plus the converted GIFs) needs the public R2 bucket, which needs Nick's OK. Until then the preview links the existing Framer URLs and the Gate A report says so. Two playground videos have no poster; one is generated at migration.
- Result: no R2 for images, and roughly 60–70 MB of images in the repo instead of 168 MB. Committed media can't be removed from a public history, so the bulk migration PR lists every file for review before merge.

### D9 · Stealth policy change (settled by D19)
Relayed from another thread, not yet confirmed by Nick in the orchestrator thread: the secret is the product and its description, not the name. If confirmed: names may appear in the repo, captures and site; the guard's pattern file drops to descriptions only; the home captures are published after checking that no description is readable; description text is scrubbed from `framer/` on the integration branch; the live Framer site is left alone. PLAN.md's Privacy section and the `sideProject` schema (`redacted` rows store no name) get updated to match. Not applied yet: it loosens a privacy rule in a public repo and can't be reversed after a push.

### D8 · Orchestrator runs the capture command
PLAN.md routes the full screenshot run to Astra. Codex is down (see STATUS), and the run is one resumable command with no judgment in it, so the orchestrator started it rather than leave parity idle. No model was substituted for any authored work. Captures land in `MIGRATE_OUT/parity/`; the orchestrator reviews the home captures before any public export. Live findings from the harness: `/projects/steelhat` doesn't exist (the slug is `steelhat-studio`); `skilling-onboarding-2.0`, `skilling-trader` and `skiller-whale` are live but not in the sitemap, and `skilling-trader` is `noindex`.

### D7 · Stealth codenames assigned in home-table order (retired by D19)
S1, S2, S3 follow the order of the stealth rows in the home page's side-projects table. The map lives in `MIGRATE_OUT/stealth-map.json` until the private repo exists. **ASK:** Nick confirms or reorders.

### D6 · Stealth guard: local hooks, patterns outside the repo
`scripts/check-stealth.mjs` plus `.githooks/pre-commit` and `pre-push`. Patterns are read from `MIGRATE_OUT/stealth-names.txt`, so no name, hash or hint lives in Git or CI. The hooks also block pushes to `main` and anything that isn't a named branch. `core.hooksPath=.githooks` is set in the shared repo config, so it applies to every worktree. Nick's main checkout has no `.githooks/` yet, so it runs no hooks there, same as before. Undo with `git config --unset core.hooksPath`. The orchestrator also runs `--range` on every PR before merging. CI skips the check by design: it can't hold the patterns.

### D5 · Hosting: Workers Static Assets, not Pages
Cloudflare's Pages docs (modified 2026-11-28) say: "For new static sites and full-stack applications, start with Cloudflare Workers." An assets-only Worker has no script, so requests are free and unbilled. Consequences:
- No Astro adapter. `wrangler.jsonc` with `assets.directory = ./dist` and `not_found_handling = "404-page"` (a real 404 status).
- `_redirects` (2,000 static + 100 dynamic) covers the redirect map, including `/invoice` to the external host. It can't match on hostname, so **apex → www stays a Cloudflare redirect rule**, set at cutover with Nick's OK.
- 25 MiB per-file limit: video can't ship in `dist`. It goes to R2, as planned.
- Preview URLs are public by default, so every non-production hostname sends `X-Robots-Tag: noindex`.
- `html_handling` is pinned explicitly once the redirect map shows which trailing-slash form Framer serves.

### D4 · Framer access is the CLI, not the MCP
There's no Framer MCP in this environment and T3 gives delegates no MCP servers. `npx @framer/agent` works and is already authenticated: the probe read one Projects row (121 fields, 30 items) and one code-component source. PLAN.md's "MCP `api.files.read`" means `framer.getCodeFiles()` through the CLI. Read-only use only. Framer shows 15 code files, including `CMS_Video.tsx`, which PLAN.md doesn't list.

### D3 · LCP gate is lab-measured
"LCP ≤ 1.5 s median of 3 on a named mobile profile" is run as Lighthouse with simulated mobile throttling against the built site, median of 3 runs. Compressed JS bytes stay the hard, deterministic gate. Field data can't gate a PR.

### D2 · Migration is a script; shards review it
`scripts/migrate` turns the export into MDX and JSON deterministically and can be rerun. The per-slug shards review and fix that output; they don't hand-type content. This keeps the one-owner-per-file rule and removes a way for fields to be invented.

### D1 · Cards have no page, so their old URLs redirect
About 25 live `/projects/:slug` URLs become cards. Default disposition: 308 to `/projects#<slug>`. Listed per URL in the redirect map and confirmed at Gate A. **Schema-adjacent: Nick confirms at Gate A.**
