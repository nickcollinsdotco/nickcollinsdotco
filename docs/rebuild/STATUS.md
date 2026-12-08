# Rebuild status

Updated 2026-12-08 · orchestrator: Fable 5.2

## Now: Phase 0, capture

Current integration SHA: see branch tip (was `8bc954f` before the parity export) on `rebuild/integration` (branched from `origin/main` `86c21dd`). Delegates branch from the tip at launch.

## Needs Nick

0. **Codex (ChatGPT - TDFY) won't start delegates.** T3 fails with "Cannot create Codex shadow home entry 'db-backups' … already exists and is not a symlink". Every Astra, Sol and Terra task is paused until that stale folder is renamed. Exact fix is in the chat thread. I haven't switched accounts or models.
1. **Privacy finding (stealth).** Details are in the chat thread and in `MIGRATE_OUT/PRIVATE_NOTES.md`, not here. Needs a decision before Gate A. It also decides whether the home captures can be published.
2. **Codename order** S1–S3 (D7). Confirm or reorder.
3. **Cloudflare preview project.** OK to create one Worker on `workers.dev` for the Gate A preview? Needs an API token; I'll ask through the secure card when it's time.
4. **Zone export** from Cloudflare into `MIGRATE_OUT/dns-zone-export.txt`. Not urgent; required before the cutover plan. Mail notes are in `MIGRATE_OUT/PRIVATE_NOTES.md`.

## Done

- Preflight: `rebuild/integration` worktree from `origin/main` (`86c21dd`). Docs, glossary and ignore rules committed. Main checkout and `workbench/` edits untouched.
- Stealth guard: hooks on commit and push; patterns live outside the repo (D6).
- Framer probe: passed through the CLI (D4).
- DNS and mail recorded read-only → `DNS.md`.
- Hosting: Workers Static Assets (D5).
- Delegate accounts: TDFY for Claude and Codex.
- Live capture done: 90 of 90, 0 failed, both themes asserted. 14 routes exported to `docs/rebuild/parity/framer/` (168 WebP, 26 MB; see its `index.md`). The home page's 12 captures stay private pending the stealth decision. `/playground` is cut at 20,000 px.
- Screenshot harness merged (PR #3, Sonnet): `scripts/parity/` with capture, compare and a gated public export. Theme switching asserted per capture. Sample captures reviewed.

## In progress

| Task | Owner | State |
|---|---|---|
| Export + manifest | Astra · medium | **paused**: Codex provider error at launch |
| Component source dump | Astra · low | **paused**: same |

## Next

1. After the export: asset hashes + playground contact sheet (Astra), redirect map (Astra drafts, Sol reviews).
2. `INVENTORY.md` (orchestrator).
3. Phase 1: schemas → scaffold (Sol) → Keystatic round trip on Orbital (Sol) → fan-out.

## Blocked

- Export, component dump, and everything downstream of the export (asset hashes, contact sheet, redirect map, INVENTORY, Phase 1): waiting on the Codex fix above.
- The privacy finding blocks Gate A, not Phase 0.
- The delegate-side Framer probe is unproven until a Codex delegate starts. The orchestrator-side probe passed.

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
| Phase 0 | 3 launched: 2 Astra failed at start (no tokens used), 1 Sonnet completed (harness, PR #3) | |
| Phase 1 | | |
