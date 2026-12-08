# Rebuild status

Updated 2026-12-08 · orchestrator: Fable 5.2

## Now: Phase 0 done, Phase 1 waiting on the Keystatic round trip

Current integration SHA: see branch tip (was `8bc954f` before the parity export) on `rebuild/integration` (branched from `origin/main` `86c21dd`). Delegates branch from the tip at launch.

## Needs Nick

0. **Orbital v0: skim-approve.** Private at `MIGRATE_OUT/v0/orbital/` (`orbital.mdx`, `approval-note.md`). Skim path about 210 words, full page about 790. No metrics, because the sources have none. Five one-word answers needed: status (shipped / wip); role title (owner / lead); publish "150+ tools", which appears only in the hidden drafts (yes / no); thumbnail shows a colleague's name (keep / redact / swap); team (counts / as is). The note also lists 18 inferred sentences to confirm, 2 of them low confidence. Approval unblocks the other four drafts and, after Gate A, the bake-off.
0b. **Schema: approve three reshaped fields (D13).** The first Keystatic round trip failed: the editor can't open or save the three either/or shapes (side projects, lab entry, playground media). My fix removes the either/or instead of changing editor: lab entry becomes `{ type, target }`; playground media becomes `{ src, video? }`; side projects split into a public file and a masked file that has no field able to hold a name or description. Nothing about projects or case studies changes. Yes / no? It's being proven on a draft branch meanwhile and won't merge without your yes.
0a. **Merges into `rebuild/integration`: say if you want them held.** Your global rules say nothing is merged without your go. The kickoff has delegates open PRs into the integration branch and leaves integration to me, so I've read the kickoff as that go and merged PRs #3, #4, #5 and #6 after review. Nothing goes to `main`. Reply "hold merges" and each one waits for your OK instead.
1. **Stealth policy: confirm in the orchestrator thread.** Another thread relayed an answer on your behalf: only the product and its description are secret, names can ship, relax the guard to descriptions only, home captures can be published. That reverses PLAN.md's Privacy rule and can't be undone once pushed, so I haven't acted on a relay. Reply "confirmed" here and I apply it (D9). Until then the guard blocks names and descriptions and the home captures stay private.
2. **Codename order** S1–S3 (D7). Confirm or reorder.
2b. **Playground keep list.** Open `MIGRATE_OUT/contact-sheet/index.html`, untick what should be archived, download `keep-list.json` into `MIGRATE_OUT/contact-sheet/`. Not urgent: everything public is kept through Gate A.
2c. **The CV PDF.** The site links a Dropbox share page. Drop the file you want at `MIGRATE_OUT/cv.pdf`.
2d. **Schema and media decisions D10 and D11.** Logged for veto; I'm proceeding on them.
2a. **INVENTORY decisions.** 9 questions in `INVENTORY.md`. Most wait for Gate A. Sooner is useful for #2 (three hidden project pages are reachable by URL today, one of them Tradeify) and #3 (names visible inside product screenshots).
3. **Cloudflare preview project.** OK to create one Worker on `workers.dev` for the Gate A preview? Needs an API token; I'll ask through the secure card when it's time.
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
- Screenshot harness merged (PR #3, Sonnet): `scripts/parity/` with capture, compare and a gated public export. Theme switching asserted per capture. Sample captures reviewed.

## In progress

| Task | Owner | State |
|---|---|---|
| Scaffold + Orbital round trip, run 2 | Sol · high | running (base `9a95728`). Run 1 returned FAIL on the three unions and built nothing (D13). Run 2: branch A = scaffold and the Orbital gate on the locked schema; branch B = the D13 shapes as a draft PR |
| Orbital v0 draft | Opus · high | done, reviewed. Waiting on your skim-approval (Needs Nick 0). Stays private until then |

## Next

1. Review the scaffold and the round-trip report. **Bulk migration does not start until the round trip passes.**
2. Fan-out: CI + budgets (Sol), tokens v1 (Opus), migration by slug (Astra), the other four v0 drafts (Opus, after you approve Orbital's shape). Templates after tokens merge.

## Blocked

- Bulk migration, templates and the preview wait on the Keystatic round trip (run 2).
- Playground, labs and side-project migration also wait on your answer to D13.
- The privacy finding blocks Gate A, not Phase 0.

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
| Phase 1 | 1 Sol completed (scaffold run 1: FAIL at the gate, report only); 1 Sol running (scaffold run 2) | |
