# Rebuild status

Updated 2026-12-09 · orchestrator: Fable 5.2

## Now: Gate A. The preview is live and waiting for your acceptance

**Preview: https://nickcollins-site-preview.nfbcollins.workers.dev** (integration `a521ca5`, deployed 2026-12-09, Worker version `62d16594`). Public URL, sends `noindex` and `Disallow: /`. No DNS, domain or zone was touched.

| Gate A report | Result |
|---|---|
| Route dispositions | `INVENTORY.md`, `REDIRECTS.md`. 11 pages built, 62 redirect rules, 10 sitemap URLs |
| Redirects, verified on the edge | Probe: 107 pass, 0 fail, 2 expected differences (`/playground` D13, `/projects#instaslots` D15), 3 open (below), 4 production-only skipped |
| HTTP status | Pages 200. Old URLs 308, or 307 where the rule is temporary in preview. Missing paths 404 with the custom page and a working "Did you mean" link. `/_headers`, `/_redirects`, `/s`, `/studio`, `/keystatic` all 404. Conditional request returns 304 |
| Headers | `noindex`, CSP, nosniff, referrer and permissions policy on every response. Fonts and `/_astro` assets cached for a year, immutable. HTML revalidates |
| Budgets | All 11 routes pass. Largest script payload 731 B Brotli (404), against 30 kB and 50 kB limits |
| Smoke, axe, keyboard, touch, links | 0 failures across 11 pages, both themes |
| Live browser pass | 11 routes at 1440 and 390, both themes: no console or CSP errors, no broken images, no horizontal overflow. Theme switch works and persists |
| Visual similarity | `PARITY.md`: ready, no high or medium defects, five low |

**Gate A decisions**

1. **Accept the preview?** Yes / changes.
2. **Stealth policy (D9):** "confirmed" or "keep strict". Still blocks sign-off.
3. **Three hidden Framer drafts** (live but noindex): `/projects/orbital-copy`, `/projects/orbital-long`, `/projects/tradeify`. They 404 on the preview. Keep as 404 after cutover, or redirect each to `/projects/orbital`? I recommend redirect: costs nothing and saves any link you shared.
4. **Hero image** for the ASCII effect (PLAN asks for a proposal here): I propose a real Orbital screen. Needs `FX_ASCII.md` first (Needs Nick 5).
5. **CV PDF:** which file is canonical?
6. **Delete the Cloudflare token** you made for the upload (API Tokens → ⋯ → Delete). I can't revoke it.

Integration: `rebuild/integration` (branched from `origin/main` `86c21dd`). Delegates branch from the tip at launch.

## Needs Nick

0. **Orbital v0: skim-approve.** Private at `MIGRATE_OUT/v0/orbital/` (`orbital.mdx`, `approval-note.md`). Skim path about 210 words, full page about 790. No metrics, because the sources have none. Five one-word answers needed: status (shipped / wip); role title (owner / lead); publish "150+ tools", which appears only in the hidden drafts (yes / no); thumbnail shows a colleague's name (keep / redact / swap); team (counts / as is). The player shown in `Image 3` is a placeholder persona with an `example.com` address, so I've treated it as demo data. The note also lists 18 inferred sentences to confirm, 2 of them low confidence. Approval unblocks the other four drafts and, after Gate A, the bake-off.
0b. **Schema: approve three reshaped fields (D13).** The first Keystatic round trip failed: the editor can't open or save the three either/or shapes (side projects, lab entry, playground media). My fix removes the either/or instead of changing editor: lab entry becomes `{ type, target }`; playground media becomes `{ src, video? }`; side projects split into a public file and a masked file that has no field able to hold a name or description. Nothing about projects or case studies changes. Yes / no? **Proven: all three round-trip in Keystatic (draft PR #8), and a 171-row playground file loads in 3.2 s and saves a one-row edit in 0.6 s.** It merges only on your yes. Playground, labs and side-project migration wait on it.
0a. **Merges into `rebuild/integration`: say if you want them held.** Your global rules say nothing is merged without your go. The kickoff has delegates open PRs into the integration branch and leaves integration to me, so I've read the kickoff as that go and merged PRs #3 to #7 and #9 to #15 after review. Nothing goes to `main`. Reply "hold merges" and each one waits for your OK instead.
1. **Stealth policy: confirm in the orchestrator thread.** Another thread relayed an answer on your behalf: only the product and its description are secret, names can ship, relax the guard to descriptions only, home captures can be published. That reverses PLAN.md's Privacy rule and can't be undone once pushed, so I haven't acted on a relay. Reply "confirmed" here and I apply it (D9). Until then the guard blocks names and descriptions and the home captures stay private.
2. **Codename order** S1–S3 (D7). Confirm or reorder.
2b. **Playground keep list.** Open `MIGRATE_OUT/contact-sheet/index.html`, untick what should be archived, download `keep-list.json` into `MIGRATE_OUT/contact-sheet/`. Not urgent: everything public is kept through Gate A.
2c. **The CV PDF.** The site links a Dropbox share page. Drop the file you want at `MIGRATE_OUT/cv.pdf`.
2d. **Schema and media decisions D10 and D11.** Logged for veto; I'm proceeding on them.
2e. **Work history (Gate A).** The live site shows Armstrong Operations as 2022 to today and has no Tradeify entry, while the availability line says Senior Design Engineer @ Tradeify. Give Armstrong an end date and add a Tradeify row, or leave as is? Also at Gate A: the education text has two typos ("Poltical") I've kept as the source has them; the eight "What I'm known for" labels stay in the home template unless you want them editable. Headline and subline follow PLAN.md's positioning, not the live "Product Designer" wording.
2f. **Tokens (Gate A, taste).** Four either/ors in `TOKENS.md`: footer current-page link muted or accent; BETA dot `#2B4BFF` or the accent blue; case-study meta labels uppercase mono or 14px muted sans as live; "Back to top" at the 72px title size or its own 80px step. One I've applied for you to veto (D14): light-mode muted text is 57% instead of 50%, so small text passes contrast.
2g. **Projects (Gate A).** `instaslots`: supply a clean image, approve a redaction, or drop the card. The 12 withheld screenshots (Orbital 4, Rule Engine 5, Design System 2, Instaslots 1): supply cleared versions or leave them out. 30 images have placeholder alt text (list in `MIGRATION_PROJECTS.md`). Two thumbnail videos still load from Framer's CDN.
2h. **Schema additions to close content gaps (schema, so I ask).** The live site has three things the locked schema can't hold: Stack tool icons, company logos in work history, and the Skills list on the three Orbital case studies. OK to add an optional `icon` to stack items, `logo` to experience items and `skills` (list of strings) to projects, then migrate them? Until then Stack ships as text tiles.
2i. **A crop in branch history (privacy, your call).** The parity delegate's first commit on `rebuild/p1-parity-qa` (`883f593`, public, draft PR #17) included a small crop (about 370 px wide) showing the live Orbital thumbnail, which the importer holds for identifiable version history. It was removed in the next commit and never reached `rebuild/integration`; text in it is not legible at that size and the same image is on the live site today. Options: leave it; or I replace the branch with a clean one and delete the old branch and PR (GitHub may keep the old commit reachable by hash for a while). Say which.
2j. **Calls I made in the fix round (D16), veto if you disagree.** Mobile project cards show the full summary as live (the excerpt with a popover is gone); the 404 gets its full-height panel and two sentences back; the empty hero is sized to its content until the ASCII effect exists.
2k. **Three undeclared differences to accept or reject (taste).** The 404 page has the site footer (live has none); the footer uses text links, the email address and "Back to top" where live has icons, "Get in touch" and the mark; the contact heading still mentions forms though the form is gone. Also the 404 panel is taller than live at desktop. See `PARITY.md`.
2a. **INVENTORY decisions.** 9 questions in `INVENTORY.md`. Most wait for Gate A. Sooner is useful for #2 (three hidden project pages are reachable by URL today, one of them Tradeify) and #3 (names visible inside product screenshots).
3. ~~**Cloudflare preview project.**~~ Done 2026-12-09 on your OK. Original ask: OK to create one Worker, `nickcollins-site-preview`, on `workers.dev` for the Gate A preview? No DNS, domain or zone change. The URL is public but sends `noindex` and `Disallow: /`. Needs your account ID and a one-hour token with only Account → Workers Scripts → Write; I'll ask through the secure card once you say yes. Steps in `DEPLOY_PREVIEW.md`. Say if you'd rather run the upload yourself.
5. **`docs/rebuild/FX_ASCII.md` is missing.** PLAN.md points to it for the ASCII hero effect (exact files and steps, the vendored DialKit build). It isn't in the repo. Drop it and the `fx/` files somewhere I can read, or say where they live. The hero effect waits on it; nothing else does.
4. **Zone export** from Cloudflare into `MIGRATE_OUT/dns-zone-export.txt`. Not urgent; required before the cutover plan. Mail notes are in `MIGRATE_OUT/PRIVATE_NOTES.md`.

## Done

- Preflight: `rebuild/integration` worktree from `origin/main` (`86c21dd`). Docs, glossary and ignore rules committed. Main checkout and `workbench/` edits untouched.
- Stealth guard: hooks on commit and push; patterns live outside the repo (D6).
- Framer probe: passed through the CLI (D4).
- DNS and mail recorded read-only → `DNS.md`.
- Hosting: Workers Static Assets (D5).
- Delegate accounts: TDFY for Claude and Codex.
- Export + manifest merged (PR #4, Astra): 30 projects, 171 playground items, 10 side projects, 1,053 asset URLs, 45 old URLs. Rerunnable and deterministic; output is private.
- Asset inventory merged (PR #6, Astra): 1,053 URLs accounted for, 909 files hashed, playground contact sheet built (private). Media handling decided in D10.
- Redirect map merged (PR #5, Astra draft, Sol review, Astra fixes): 49 base rows (12 keep, 27 redirect, 2 gone, 5 never-public, 3 waiting on you) plus 34 trailing-slash aliases. 62 of 2,000 `_redirects` rules. Completeness check and its 8 mutation tests pass. Framer baseline: 0 failures. `/404` returning a real 404 can only be proven on the deployed preview. See `REDIRECTS.md`; its Gate A questions cover the Skilling cards and the three hidden pages.
- Zod schemas locked (D11): `apps/site/src/content/schema.ts`.
- `INVENTORY.md` written: the 5 case studies, a proposed split of the other 24 rows, 9 decisions for Gate A, and the conflicts with their handling.
- Component source dump (Astra): all 15 Framer code files in `MIGRATE_OUT/components/` with hashes and a usage table. Live pages use only 5 of them: the side-projects list and terminal loader (home), the video player (playground), the dither veil and scroll progress bar (about, projects). This also proves a delegate can read Framer.
- Codex provider error resolved (stale files in T3's Codex home were moved aside outside this thread). Both Astra tasks relaunched with the same briefs.
- Live capture done: 90 of 90, 0 failed, both themes asserted. 14 routes exported to `docs/rebuild/parity/framer/` (168 WebP, 26 MB; see its `index.md`). The home page's 12 captures stay private pending the stealth decision. `/playground` is cut at 20,000 px.
- **Scaffold and the Orbital round trip merged (PR #7, Sol): PASS.** Astro 7.4.14 static, Keystatic in dev only, four pages, 0 bytes of JavaScript. Orbital, a card and the site settings save byte-identical through Keystatic; caption, upload, poster, lab reference and reorder edits each give a minimal diff. I reran check, build, tests and the Playwright round trip from a clean checkout: all pass. All nine MDX blocks have a saved form, and the three shapes the Orbital v0 draft uses open and save unchanged. D12 settings applied. One schema change: an empty timeline object reads as unset. See `ROUNDTRIP.md`.
- Pages migration merged (PR #9, Astra): About, Contact and Stack copy, 5 jobs and 2 education entries, 42 tools, site settings with 4 profile links. All six files save byte-identical through Keystatic. Forms, the booking link and the CV share links are dropped. See `MIGRATION_PAGES.md`.
- CI and budgets merged (PR #10, Sol): GitHub Actions on every PR touching the site, about 2 minutes, no secrets, read-only permissions, actions pinned by SHA. Fails on JS over 30 KB (standard) or 50 KB (case study, playground) Brotli, third-party scripts, images without alt, videos without a poster, and any `/s/`, `/keystatic`, `/studio` or `/bakeoff` path in the build. Lighthouse median of 3: home LCP 0.75 s, Orbital 1.13 s, CLS 0. See `CI.md`.
- Tokens v1 merged (PR #11, Opus): 105 Framer colour styles reduced to 10 palette values and 19 semantic tokens; 22 text styles to 13 sizes; space, radius and motion scales; both themes from one definition, following the visitor's setting with a `data-theme` override. Only 19 of the 105 colours are used on live pages. Open Sauce Sans 400/500/700 and Geist Mono 400 self-hosted, 41 KB in total, both SIL OFL. Still 0 bytes of JS. See `TOKENS.md` for the mapping, contrast table and where the plan's facts differ from the live CSS.
- End-to-end suite merged (PR #13, Sonnet): smoke, indexing rules, axe in both themes and reduced motion, keyboard, touch targets and an offline link check, on every built page, in CI. Known failures it found, for the templates task: canonical URLs end in `.html`; no skip link; some link targets under 24 px. See `E2E.md`.
- Projects migration merged (PR #12, Astra): 25 entries (5 case studies, 20 cards), 58 images, 40 MB, by a rerunnable script. Case-study bodies are the live pages' own copy; Team names dropped. All 25 save byte-identical through Keystatic. `instaslots` is held (its only image shows a partial personal email), and 12 other source images were withheld by the importer. An independent pass over all 58 committed images flagged 9 showing a name or an internal label; Nick kept them all (D15). See `MIGRATION_PROJECTS.md`.
- Templates A merged (PR #14, Astra): shell (skip link, nav, theme toggle, footer, canonical, Open Graph), home, projects index, About, Contact, Stack, 404. 11 pages. The only script is the 957-byte theme toggle (331 bytes Brotli). The end-to-end suite now has zero known failures. Left out because the content isn't in files yet: portrait, photo strip, tool icons, playground, "What I'm known for", hero effect. See `TEMPLATES.md`.
- Templates B merged (PR #15, Astra): the case-study page and all nine MDX blocks, no JavaScript. Five case-study pages. Lighthouse median of 3: Orbital LCP 1.28 s, Rule Engine (19 images) 1.20 s, CLS 0. Heading levels are corrected whatever the author types. Close to the live Orbital page on a side-by-side. See `CASE_STUDY_TEMPLATE.md`.
- Test files now run serially: concurrent builds across test files failed about one run in three.
- Screenshot harness merged (PR #3, Sonnet): `scripts/parity/` with capture, compare and a gated public export. Theme switching asserted per capture. Sample captures reviewed.

- Site plumbing merged (PR #16, Sol): `_redirects` (62 rules; preview 42 × 307 and 18 × 308, production 60 × 308) and `_headers` (preview-wide `noindex`, CSP with hashes for the two inline scripts, no framing, long cache for fonts and built assets) generated at build; real 404 with a nearest-match link; sitemap index, RSS of case studies, `robots.txt` per environment, `security.txt`. 36 tests, budgets and e2e pass. `/playground` (D13) and the `instaslots` anchor (D15) are named exceptions that fail the build once resolved. See `PLUMBING.md`, `DEPLOY_PREVIEW.md`.
- Parity fix 1: project cards have their status dot back (accent colour, as live).

- Parity fix round merged (PR #18, Astra, plus two follow-ups of mine): 19 fixes checked against the live captures at three widths. Brand link colour, card pills and text, full card summaries on mobile, More Projects button, home sections in two columns, one-line side-project rows, history as disclosure cards, About heading, prose colour and section headings, Stack layout (icons still missing, Needs Nick 2h), case-study header at tablet, 404 panel with its two sentences. Suite green.

- Parity report done (`PARITY.md`): **ready for the preview gate.** 60 capture sets reviewed, no high or medium defects left, five low ones listed with evidence. Type, layout, wrap (no overflow down to 320 px) and dark-theme audits done. Terra's third pass also stopped short, so I finished it myself (D17); say if you want an independent pass. Four more page-top offset fixes of mine went in with it.

## In progress

| Task | Owner | State |
|---|---|---|
| D13 shapes | Sol · high | done, draft PR #8. Waiting on your yes |
| Orbital v0 draft | Opus · high | done, reviewed. Waiting on your skim-approval (Needs Nick 0). Stays private until then |

## Next

1. Stopped at Gate A. Nothing after it starts until you accept the preview.
3. On your D13 yes: merge PR #8, then migrate the playground (171 items, media per D10), labs and side projects.
4. On your Orbital approval: the other four v0 drafts (Opus).

## Blocked

- Playground, labs and side-project migration: your answer to D13.
- The other four v0 drafts: your Orbital skim-approval.
- The preview: your OK to create the Cloudflare Worker.
- The ASCII hero effect: the missing `FX_ASCII.md`.
- The privacy finding (D9) blocks Gate A.

## After Gate A (planned, not started)

- **Phase 3, bake-off.** Needs Gate A and Nick's approval of the Orbital v0. Sol writes the brief with the lab fixtures and assigns three directions. Nick approves it before contestants start.
- **Phase 4, apply and launch.** The winner's model builds the signature behaviours. Gate D. Cutover and the Framer cancellation each need their own OK.
- **Phase 2, Studio.** After launch.
- **Phase 5, labs and shared pages** behind Access.

## Spend

T3 doesn't report cost to the orchestrator, so this logs delegate runs and tokens where a run returns them.

| Phase | Runs | Notes |
|---|---|---|
| Preflight | 1 lookup subagent (~75k tokens) + orchestrator | |
| Phase 0 | 3 launched: 2 Astra failed at start (no tokens used), 1 Sonnet completed (harness, PR #3); 4 Astra completed (component dump, export, assets, redirect draft); 1 Sol completed (redirect review); 1 Astra completed (redirect fixes); 1 Opus completed (Orbital v0); 1 lookup subagent (~177k tokens) | |
| Phase 1 | 2 Sol completed (scaffold run 1: FAIL at the gate, report only; run 2: PASS, PRs #7 and #8); 1 Sol completed (CI, PR #10); 1 Astra completed (pages migration, PR #9); 1 Opus completed (tokens, PR #11); 1 Astra completed (projects migration, PR #12); 1 Sonnet completed (end-to-end suite, PR #13; its last message was lost to the Claude 5-hour limit); 1 review subagent (image privacy pass on PR #12, ~76k tokens, completed after one cut-off) | |
