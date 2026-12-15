# Rebuild status

Updated 2026-12-15 · orchestrator: Opus 5.5 · accounts: Personal (Claude), Nco (Codex)

## Now: Gate A accepted. Finishing the Phase 1 content

Preview: https://nickcollins-site-preview.nfbcollins.workers.dev (integration `a521ca5`, 2026-12-09). It is behind integration until the next upload.

Nick's answers are in `DECISIONS.md`, D18 to D22.

## Needs Nick

Nothing right now. Coming up, each a one-word answer:

1. **Preview refresh.** Uploading the new build needs a Cloudflare token again. I'll ask once everything below has merged.
2. **The other four case studies:** approve each draft, yes or no. All four are ready (`MIGRATE_OUT/v0/`). I recommend yes to Skilling, Skiller Whale and Rule Engine as written. Design System has one line only you can confirm: that engineering built from the same token JSON.
3. **22 playground images** show names, emails, account numbers or children's faces. Keep or hold? I recommend hold (list in `MIGRATE_OUT/reviews/playground-image-review.md`).
4. **The bake-off brief,** including whether Fable competes.

Before the cutover plan, not urgent: a zone export from Cloudflare into `MIGRATE_OUT/dns-zone-export.txt`.

## In progress

| Task | Owner | State |
|---|---|---|
| Bake-off brief | Sol · high | drafting. Comes to Nick before any contestant starts |
| Rule Engine and Design System drafts | Opus · high | done and reviewed. Private, waiting on approval |
| Skilling and Skiller Whale drafts | Opus · high | done and reviewed. Private, waiting on approval |

## Next

1. Refresh the preview once Nick says go.
2. Publish the case-study drafts Nick approves.
3. Nick approves the bake-off brief before any contestant starts.

## Blocked

- Playground and thumbnail video still load from Framer's CDN. Moving them needs an R2 bucket, which isn't approved. It has to happen before Framer is cancelled.

## Not approved

Merging to `main`, cutover, DNS, edits to the live Framer site, cancelling Framer, an R2 bucket, starting the bake-off.

## Done

- Preflight: `rebuild/integration` worktree from `origin/main` (`86c21dd`). Docs, glossary and ignore rules committed. Main checkout and `workbench/` edits untouched.
- Stealth guard: hooks on commit and push; patterns live outside the repo (D6).
- Framer probe: passed through the CLI (D4).
- DNS and mail recorded read-only → `DNS.md`.
- Hosting: Workers Static Assets (D5).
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
- Preview Worker created and checked on Cloudflare (2026-12-09): 107 redirect checks pass, 0 fail; budgets, axe and browser pass clean. Gate A accepted 2026-12-15.
- Content shapes merged (PR #8, Sol, finished by the orchestrator): union-free labs, playground and side projects, plus `icon`, `logo` and `skills`. The ten real side-project rows are in. 36 tests, budgets, end-to-end and the Keystatic round trip pass.
- URLs and cards merged (PR #19, Astra): every card URL redirects for good, the two Orbital drafts go to `/projects/orbital`, `/projects/tradeify` and `/cv.pdf` are 404s, and Instaslots is gone. Two Skilling cards lose dates that fall after the Skilling role ended. INFO pills are hidden on cards. 37 tests pass.
- Work history, logos and icons merged (PR #21, Astra): Tradeify added, Armstrong ends 2025, seven company logos, all 42 Stack icons, the skills list, and the copy fixes. Tradeify has no logo or summary because no approved one exists. I then set the About section headings back to the live size and enlarged the mobile Stack heading.
- Home hero merged (PR #22, Astra): the Orbital rule builder behind the ASCII lens, dark in both themes, plus the portrait, "What I'm known for" and a four-photo strip. The shader matches the kit apart from its settings. It falls back to a still image without WebGL2 and draws one frame under reduced motion. Photos showing other people are left out. 40 tests, budgets and end-to-end pass on integration. See `FX.md`.
- Orbital v0 published to integration (PR #20, Opus): Design Lead, Q4 2023 to Q4 2025, two decisions with the detail folded away, no outcome claims. Skills lists added to Orbital, Rule Engine and Design System.
- Playground merged (PR #23, Astra): 138 items, masonry grid, keyboard and touch viewer, videos play only on request. 22 items are held back and were never pushed; I checked every file in the branch history. Playground is now in the nav. See `MIGRATION_PLAYGROUND.md`.
- About has its portrait (a still from the live video, which is 66 MB and needs R2) and the same four photos as home. Photos of other people stay out until Nick says otherwise.
- Polish pass over home, About, Playground, Orbital, Stack and Contact at 320 to 1,920 px in both themes: no overflow, no console errors. Footer links now sit in even rows on small screens.

## After this

- **Phase 3, bake-off.** Gate A and the Orbital working draft are approved. It waits for the brief.
- **Phase 4, apply and launch.** The winner's model builds the signature behaviours. Gate D. Cutover and the Framer cancellation each need their own OK.
- **Phase 2, Studio.** After launch.
- **Phase 5, labs and shared pages** behind Access.

## Spend

T3 doesn't report cost to the orchestrator, so this logs delegate runs and tokens where a run returns them.

| Phase | Runs | Notes |
|---|---|---|
| Preflight | 1 lookup subagent (~75k tokens) + orchestrator | |
| Phase 0 | 3 launched: 2 Astra failed at start (no tokens used), 1 Sonnet completed (harness, PR #3); 4 Astra completed (component dump, export, assets, redirect draft); 1 Sol completed (redirect review); 1 Astra completed (redirect fixes); 1 Opus completed (Orbital v0); 1 lookup subagent (~177k tokens) | |
| Phase 1 (from 2026-12-15) | 6 launched from `2670df6`: 4 Astra (Nco), 2 Opus (Personal) | |
| Phase 1 | 2 Sol completed (scaffold run 1: FAIL at the gate, report only; run 2: PASS, PRs #7 and #8); 1 Sol completed (CI, PR #10); 1 Astra completed (pages migration, PR #9); 1 Opus completed (tokens, PR #11); 1 Astra completed (projects migration, PR #12); 1 Sonnet completed (end-to-end suite, PR #13; its last message was lost to the Claude 5-hour limit); 1 review subagent (image privacy pass on PR #12, ~76k tokens, completed after one cut-off) | |
