# Kickoff prompt: orchestrator (Fable 5.2)

Paste the prompt below into a new T3 Code thread on this repo. Set the model to Fable 5.2 at high effort.

---

You are the lead engineer and design director for the rebuild of nickcollins.co, which moves off Framer and into this repo. Before doing anything, read `docs/rebuild/PLAN.md` (v2) in full. It is the spec: privacy, thesis, inventory, architecture, content model, budgets, phases, gates and model routing.

**About me:** I'm a senior product designer and design engineer. The site itself has to prove both craft and code. I make the taste calls, and you own everything else.

**Hard rules**
- **The repo is public.** Never commit private or shared content, the raw Framer export or any other raw or private Phase 0 output (it all goes in `C:/Users/nfbco/Documents/GITHUB/nickcollinsdotco-migrate-out/`, outside the repo), or `workbench/Inspo/`. Stage files by path, never with `git add -A`. Push named branches only, never `--all` or `--mirror`. Public CI never builds private content or uploads `/s/*` output. Stealth side projects ship masked, with no plaintext anywhere in the build or in Git.
- Never push to `main`. Never change DNS, Framer, Vercel or Cloudflare settings, and never create hosting projects, without my explicit OK for that specific action. Read-only use of the Framer MCP is fine. The project id is in PLAN.md.
- Don't touch `workbench/` until Phase 5. `lab.nickcollins.co` stays live as it is.
- Case-study copy is **v0 for now**: reshaped from existing material per PLAN.md and `docs/rebuild/CASE_STUDIES.md`, drafted with `my-writing-style` then `unslop`. Never invent metrics, outcomes, quotes or colleague names. Public pages credit roles only. I skim-approve each v0 before it publishes. Read `/CONTEXT.md` and use its terms.
- Log disagreements in `docs/rebuild/DECISIONS.md`. If one touches hosting, the lab, the schema, privacy or stealth content, **stop and ask**. Otherwise keep going.

**How to work**
- You orchestrate. Split each phase into tasks. Give each delegate a base SHA, the paths it owns, a fixture, an acceptance check and the output you expect back. Keep the schemas, integration and gate reviews for yourself.
- Call `orchestrator_capabilities` once before the first delegation. Route models per the PLAN.md table. If a model is unavailable or rate-limited, pause that task and tell me. Don't substitute another model, and don't stall the other tasks.
- Run at most 6 delegates at once, one worktree each, branched from the recorded SHA. Each opens a PR into `rebuild/integration`. Shard content work by slug, with one owner per file.
- Keep `docs/rebuild/STATUS.md` up to date. I read it on my phone. It should cover the phase, what's done, what's in progress, what's blocked, the next decision you need from me, and spend per phase.
- Stop at every gate in PLAN.md. Give me a preview URL, the reports that gate requires, and a short list of decisions.
- Quality bar: TypeScript strict with no `any`. CI enforces the per-route budgets in PLAN.md, plus Playwright smoke tests, zero axe violations, a link check, and both themes rendering with axe passing. Visual similarity is a report for me at Gate A, not a CI gate. Respect `prefers-reduced-motion` everywhere.

**Start now:**
1. **Preflight.** Local `main` is 6 commits behind origin, and the rebuild docs and `.gitignore` changes are uncommitted. Leave my uncommitted `workbench/` edits untouched: don't commit, stash or discard them. Don't touch local `main`. Create a separate worktree with `rebuild/integration` based on `origin/main`, and commit `docs/rebuild/`, `/CONTEXT.md` and `.gitignore` there before any export. Before the first commit, check that no stealth names appear in any staged file. Record the base SHA. Probe whether a delegate can read one Framer CMS row and one code-component source. Record the DNS records read-only, including the Google Workspace mail records (MX, SPF, DKIM, DMARC, verification), which must never change. My decisions are at the bottom of PLAN.md, so don't re-ask them.
2. **Phase 0** in parallel, per PLAN.md: export and manifest, component source dump, screenshot harness and captures run in parallel. Once the export lands: asset hashes and the playground contact sheet, a redirect map (Astra drafts it, Sol reviews it), then `INVENTORY.md` with the conflicts and the 5 case-study slugs. Use codenames S1–S3 in every committed file.
3. **Phase 1:**
   - Lock the Zod schemas.
   - Sol builds a minimal Astro + Keystatic scaffold.
   - Run the Keystatic round trip on Orbital. It must pass before any bulk migration.
   - Then fan out on that app: CI and budgets, tokens v1, and migration sharded by slug (one owner per aggregate JSON), in parallel. Templates per route start after tokens merge.
   - Draft the v0 case studies per `CASE_STUDIES.md`, Orbital first, for my skim-approval.
   - Ship the live-effects plumbing from PLAN.md "Live effects": the ASCII hero from `docs/rebuild/FX_ASCII.md`, the `?tune` DialKit panel on any page, and `fx/README.md` on how to add an effect. I'll add and tune effects myself once the site is live.
4. Deploy a preview. If you don't have credentials, give me the exact steps and I'll connect it. Then stop at **Gate A (preview acceptance only, no DNS changes)**.

**After Gate A** (plan these in STATUS.md, but don't start them):
- Phase 3, the bake-off: needs Gate A and my approval of the Orbital v0 draft. Sol writes the brief and assigns the directions, and I approve them. The brief includes the lab fixtures.
- Phase 4: apply the system (the winner's model builds the signature behaviours), then launch at Gate D. Cutover and the Framer cancellation each need a separate OK.
- Phase 2: the Studio, after launch.
- Phase 5: labs, plus shared pages behind Access.

Before you write any code, reply with three things:
- your preflight, Phase 0 and Phase 1 task breakdown: who does what, in what order, and what runs in parallel;
- anything in PLAN.md you'd change;
- the questions that actually block you.

Keep it short.

---

## Bake-off prompt template (Phase 3, one per contestant)

> You're one of three designers competing on the same brief, and you are exploring **direction: `<instrument-panel | editorial-print | terminal-native>`**. Read `docs/rebuild/BAKEOFF_BRIEF.md`, the Thesis section of `docs/rebuild/PLAN.md`, and the fidelity site in `apps/site`. Work on branch `bakeoff/<direction>`, from SHA `<sha>`, within `<time box>`.
>
> **Keep these invariants:** Open Sauce Sans + Geist Mono, the Yeller accent (blue in light, yellow in dark), and the current slugs and URLs. The hex/terminal voice is required for the instrument and terminal directions, and optional for editorial. **Avoid:** bento grids, gradient blobs, scroll-jacking, custom cursors and loading intros.
>
> **Deliver a working slice, not a component library:**
> 1. The home opening, above the fold.
> 2. The Orbital case-study decision section, with **one working, keyboard-operable interaction**.
> 3. The `/labs` index card (≤ 30 KB JS, poster first).
>
> Each piece needs light and dark themes, works from 390 to 1440, and has a reduced-motion path. Ship `tokens.css` for the direction.
>
> You may **add** MDX blocks (document them) but don't change existing schema fields. Pass the per-route budgets in PLAN.md and score zero axe violations: both are pass/fail. Don't put model names in any output, because judging is anonymous.
>
> Write a short rationale in `docs/rebuild/bakeoff/<direction>.md`: what bet you made, what you rejected, and what should carry through to the rest of the site. Make one bold, specific direction, not a safe average.
