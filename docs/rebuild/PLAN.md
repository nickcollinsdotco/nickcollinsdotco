# nickcollins.co rebuild: off Framer, into code

Status: v2, approved by the council (final average 9.7/10) and with Nick's decisions in, 2026-12-08. Revised after a council review (Opus 5.5, GPT-6.2 Sol, GPT-6.2 Astra, Grok 4.7) that scored v1 at 6–7/10. Nothing has been built yet. The orchestrator reads this first; Nick's decisions are at the bottom.

## Goals

1. **Own the code.** The site lives in this GitHub repo, builds as static files, and deploys on push. Framer hosting is cancelled only after the redesign ships (Gate D) and a fallback window has passed.
2. **Fast, with budgets enforced in CI** (see Budgets).
3. **Easy to edit.** Nick can edit a real case study, add media, reorder, hide or feature items, and add lab or shared pages without breaking structure.
4. **A point of view.** The site is a portfolio piece in itself. It should show design-engineering judgment rather than a template (see Thesis).
5. **Fidelity first, redesign second.** Phase 1 delivers *content and URL fidelity*: every route, slug, redirect, OG tag and theme, and all content. Visual similarity is reported against a threshold. Pixel-exact matching is not a goal, because the visual layer gets replaced in Phase 3–4.

## Privacy (hard rule)

**The repo `nickcollinsdotco/nickcollinsdotco` is PUBLIC.** Cloudflare Access only protects deployed paths, not GitHub.
- `private` projects, `access` shared pages, private labs, client originals, and the raw Framer export (drafts, `home-backup`, items Framer marks Hidden, unless Nick confirms they aren't confidential, in which case they become `delisted`) **never go into this repo**. They live in a private content repo or a private R2 bucket. They are **never part of the static build on any hostname**: only the `/s/*` Worker reads private storage, at request time.
- **All raw and private Phase 0 output lives at `C:/Users/nfbco/Documents/GITHUB/nickcollinsdotco-migrate-out/` (`MIGRATE_OUT`), outside the repo and every worktree.** `scripts/migrate/out/` stays gitignored as a safety net. `workbench/Inspo/` (third-party reference images, not for redistribution) are gitignored.
- Access policies cover `/s/*` on **every** hostname: production, `*.pages.dev`/`*.workers.dev`, and previews. Protected media comes from a private bucket through a signed Worker, never a public R2 URL.
- **Stealth side projects** (changed 2026-12-15, D19): the name may be public. What the product is never is: no description, one-liner, URL or preview image in the HTML, Git or these docs. Only Task Arena is stealth.
- **`delisted` = the file is public in Git but not built.** (Framer's "Hidden" maps to `delisted` only if Nick confirms the item isn't confidential; otherwise it's `private`.) Anything confidential is `private`. It lives only in the private repo from its first draft, and the Studio can't make a public file private.
- **No build, public CI or deploy, ever includes private content.** Playwright reports, screenshots and `dist` never contain `/s/*` or private media.
- Agents stage files by path, never with `git add -A`. Push named branches only, never `--all` or `--mirror`: the local `refs/t3/*` checkpoints contain unredacted data.

## Positioning (from the grill, 2026-12-08)

- **Audience:** hiring managers first, freelance clients second, design-engineering peers through the labs.
- **Headline:** "Design engineer". **Sub-line:** "Design systems and rule-driven product UX".
- **Availability** (one data field, read by both the hero and the footer): "Senior Design Engineer @ Tradeify · Open to conversations". This replaces the stale "Available from October 2026".
- Glossary: see `/CONTEXT.md`. Case-study plan: see `docs/rebuild/CASE_STUDIES.md`.

## Thesis: "the site is an instrument"

The raw material already exists: the hex-dump hero, ◔ ◡ ◔, `[BRACKET]` links, mono status pills, the "Yeller" accent (blue in light mode, yellow in dark), and the lab's dense dark instrument cards (Budget pulse, Tactile stack, @yurygok references). The direction is neutral surfaces, mono readouts and one accent that flips with the theme. Every page should read like a calibrated tool.

**Invariants** that every bake-off direction keeps: Open Sauce Sans + Geist Mono, the Yeller flip, frozen slugs and URLs. The hex/terminal voice is required for the instrument and terminal directions, and optional for editorial.
**Warmth is required:** the instrument language is balanced by the ◔ ◡ ◔ smiley, the photo strip and a personal first-person voice. Precise but not cold.
**Anti-goals:** generic bento grids, gradient blobs, scroll-jacking, custom cursors, loading intros, full-page canvases.

### Signature behaviours (named rather than an effects menu)
1. **Build-time hex hero.** The dump is generated at build time from real strings (name, role, current project). It's `aria-hidden` with a plaintext label, ships zero client JS, and hover or focus decodes it with a CSS scramble.
2. **Theme as material change.** The toggle runs a View Transition reveal from the toggle's position, and the accent cross-fades blue↔yellow in OKLCH. Under reduced motion the swap is instant.
3. **Cross-document View Transitions.** The project card's thumbnail and title morph into the case-study hero (`@view-transition { navigation: auto }`). No JS, no SPA router, plain links, and it degrades gracefully.
4. **Decision-log case studies.** See the content model. Orbital gets one keyboard-operable rule-precedence demo: pick a market and see which rule wins and why. It uses native controls, a text trace, and a static fallback with no JS. It's the only island on that route.
5. **Colophon.** The footer shows `this page · 12.4KB JS · LCP 0.9s · build a1b2c3`, stamped from CI at build time. `/colophon` tells the story of the bake-off itself (the three directions, the rubric, why one won), which is the strongest design-engineering proof on the site.

Optional later, inside the budgets: a ⌘K terminal palette (loaded on first keypress), DitherVeil 1-bit hover on `pointer:fine` only (lazy, with a static fallback), and a My_Time line ("Málaga 14:32 · available Q1").

## What exists today (inventory)

### Hosting / domains
- Cloudflare is the DNS authority for `nickcollins.co`. name.com is the registrar only (confirmed). **Mail is Google Workspace.** Record the MX, SPF, DKIM, DMARC and Google verification records, and freeze them.
- **Canonical host is `www.nickcollins.co`**: the apex returns a 308 to `www`. Keep that.
- `www` and the apex point to Framer (project **NFBento**, `X21agpuwyRuksE803Qlf`).
- `invoice.nickcollins.co` runs on **Vercel** with a Cloudflare CNAME. Framer has a redirect `/invoice → https://invoice.nickcollins.co` that must be kept.
- `lab.nickcollins.co` runs the `workbench/` app on Vercel through a custom upload script (`workbench/DEPLOYMENT.md`). It **stays where it is**.
- GA4: `G-N630TDVBJ2` (see Analytics). Favicon is a smiley squircle, and the OG image is "MacBook #04".

### Routes (Framer)
| Path | State | Notes |
|---|---|---|
| `/` | live | Hero ("Hi, I'm Nick 👋", hex-dump block, "Available from October 2026" (keep) + Google Calendar booking link (**drop**)), Side Projects table (10, status pills; 3 stealth rows scrambled), Recent Projects grid (14, video thumbs), About teaser, Work Experience, "What I'm known for", photo strip, footer |
| `/projects` | live | Index of the 28–30 projects |
| `/projects/:slug` | live | CMS detail. Only ~5 have real content (Orbital, Orbital Rule Engine, Orbital Design System, Steelhat, a Vincent Demonchaux stub) |
| `/about` | live | Bio, work history, education, CV download |
| `/playground` | live | Masonry of the Playground CMS (171 items, image/video) |
| `/contact` | live | Email only (`hi@nickcollins.co`) |
| `/stack` | live | Tools: Figma, Raycast, Tokens Studio, Linear |
| `/portfolio` | live, **orphaned** | Empty. Redirect it to `/projects` |
| `/404` | live | In the sitemap by mistake. It must return an HTTP 404 status |
| `/sw-palette`, `/sandbox/*`, `/home-backup` | drafts | Lab candidates. Do not publish them |

### CMS collections
- **Projects** (30). About 120 numbered fields (`Stat 1..8`, `Image 1..8` + `Caption`, five `Gallery *` arrays). Useful fields: Hidden, Featured, Clickable Case Study, order `#`, Title, Slug, Thumbnail (img or video), Category, Short/Long Description, Status, Client, Skills, Role, Timeline, Team, Platform, Button 1/2, Challenge/Objectives/Approach/Results.
- **Playground** (171): Title, Featured, Hidden, Slug, Image, Order, Video.
- **Projects 2, n.co CMS Database, Projects Infinite, Works Vitrine, Products**: template leftovers. Don't migrate.
- Side projects (Spectral, BotFriendly, Trace, OG Studio, BotBase, Film Studio, Agent Finance, Product Kernel, Autónomo Tax OS, plus Task Arena, stealth) are hardcoded on the home page. They become their own collection.

### Design language (tokens v1)
- **Type:** Open Sauce Sans (400/500, −0.02 to −0.04em tracking, display sizes 160–300px) and Geist Mono for labels (12–20px).
- **Colour:** neutral black/white with a light/dark toggle. **Yeller = #0011FF in light mode, #FFEE00 in dark mode.** Status pills use a coloured dot, and the footer is a grey panel.
- **Motifs:** hex-dump hero, ◔ ◡ ◔, all-caps mono labels, `[VIEW PROJECT]`, giant "BACK TO TOP".
- **Tokens:** about 110 messy colour tokens, normalized down to about 20 semantic tokens. Plain CSS custom properties, no Tailwind.
- **Framer code components** (read them through the MCP `api.files.read`): Scrambler, ScanlineText, DitherVeil, TerminalLogoLoader, Modular_Dot_Pattern, Text_Reveal, Balanced_Masonry, Link_Preview, My_Time, ScrollProgressBar, Theme_Switcher, LabsList_01–03. Port at most what the thesis uses. The rest stay as reference.

### Content issues (Nick resolves; agents don't guess)
- Orbital dates: "2021–2026" on one page, "Q4 2023–Q1 2026" on another.
- Redmenta and Study Smarter are "in progress" on the home page but SHIPPED on /projects.
- No CV on the site (D22).
- **Case studies:** Orbital (overview), Orbital Rule Engine and Orbital Design System (deep dives), Skilling, and Skiller Whale (see `CASE_STUDIES.md`). Every other project is a **card**, and its images go into the Playground tagged by project. The orchestrator proposes the split in INVENTORY.md and Nick approves it at Gate A. Template leftovers are dropped by default.
- Vincent Demonchaux is a stub. Typos such as "Backlend".

## Proposed architecture

**Astro (static) + MDX + React islands only where a demo needs one + plain CSS tokens.** Astro ships zero JS by default, Content Collections give Zod-typed frontmatter, and MDX handles case studies.

**Hosting:** Cloudflare, either **Workers Static Assets** (Cloudflare now steers new projects here instead of Pages) or Pages. **Verify which one in Phase 0.** Cloudflare already holds DNS and provides Access and R2. **Decided: Cloudflare.**

### Repo layout (target)
```
/apps/site               Astro site (public)
  src/content/           PUBLIC content only (see Privacy)
    projects/*.mdx       case studies + cards
    playground.json
    labs/*.mdx           curated showcase entries that link or embed lab.nickcollins.co
    side-projects.json
    pages/               about, stack, colophon
  src/pages/studio/      dev-only Studio route (not built for prod)
  src/components/
  src/styles/tokens.css
/workbench               existing lab, UNTOUCHED until Phase 5 (decide whether to move it then)
/scripts/migrate         Framer → files; out/ is gitignored
/docs/rebuild            plan, decisions, status, bake-off
/framer                  legacy Framer components (reference)
(private repo)           shared/, private projects, private labs, client media
```
No `packages/ui` until after Gate C. Sharing too early drags one styling system into the other.

### Content model
```ts
project = {
  title, slug, kind: "case-study" | "card",   // case-study role: "overview" | "deep-dive" | "standalone"; deep dives reference their overview
  draft: "v0" | "final",                         // v0 = inferred from existing material; awaits interview
  status: "shipped" | "wip" | "cancelled" | "on-hold" | "info",
  featured, visibility: "public"|"unlisted"|"delisted", order, timeline { start, end },
  client, role, team, platform, category, tags[],
  summary, thumbnail { src, alt, video?, poster },   // poster is required when there's a video
  links[] { label, href },
  // body = free MDX. Blocks are AVAILABLE components, not a required outline:
  // (only the Orbital demo is a JS island; SkimDeep = <details>/CSS, Compare = native range + CSS)
  // <Rail/> (sticky mono meta: role, team, timeline bar, outcome stats)
  // <Decision context options choice evidence/>  <SkimDeep/>  <TokenStrip/>
  // <Figure/> <Gallery/> <Video/> <Compare/> (keyboard range) <Embed lab="slug"/>
}
lab = { title, slug, kind: "experiment"|"tool"|"component"|"external", visibility: "public"|"unlisted"|"delisted",
        question, presets[], entry: island | iframe | url, tags, date, summary, poster }
shared (private repo) = { title, slug, audience, allowlist[], expires, changelog[], body }
sideProject = { name, status, url?, oneLiner }
stealthProject = { name, mask }                 // its own file; never a one-liner or URL
playgroundItem = { title, slug, project?, media { src, type, poster }, featured, visibility: "public"|"delisted", order, keep }
```
Visibility: `delisted` is never built. `unlisted` is built with `noindex` and left out of the sitemap and lists. Unlisted pages are public-repo content, built at normal routes (e.g. `/labs/<slug>`, `/projects/<slug>`). They're excluded from the sitemap, RSS and lists, and get `noindex`. Never put anything confidential in them, because unlisted links can be forwarded. `access` content is private-repo-only and served under `/s/*` behind Access with an email OTP allowlist. **`/s/*` is never in `dist`.** A Cloudflare Worker serves it per request from private storage: Access handles the allowlist (email OTP), and the Worker checks `expires` and the per-page allowlist for both the HTML and the media on every hostname. This needs Cloudflare. If Nick picks Vercel, the sharing design has to be redone as part of that decision.

**Case-study format = decision log:** context → options considered → choice → evidence, with a Skim/Deep toggle for a 60-second read versus the full version. **For now, copy is v0: inferred from existing material.** Interviews come later, not soon. Agents reshape the existing Framer copy (including the hidden "Orbital Long" draft), image captions and, for Skiller Whale, the live site, into decision-log form using `my-writing-style` + `unslop`. They may infer the "options considered" as plausible framing ("we weighed X against Y"), never as quotes. **They never invent metrics, outcomes, quotes or colleague names.** Public pages credit roles only. Each v0 is marked `draft: "v0"`, and Nick skim-approves each one before it publishes. Interviews later replace v0 (see `CASE_STUDIES.md`).

### Media
- Images go next to their MDX through `astro:assets` (AVIF/WebP, responsive), with thumbhash placeholders.
- **Video: Phase 0 produces a contact sheet and a keep/archive list of the 171 playground items.** Every public item is kept through Gate A, and nothing is archived until Nick approves the list. After that, only the keep set stays in the public R2 bucket (`media.nickcollins.co`). Posters are required. Video plays in view only, never autoplays offscreen, and the lightbox is keyboard-operable.
- Private media goes to a private bucket behind a signed Worker.

### Live effects (`fx/`)
Nick adds and tweaks effects himself on the live site. Phase 1 ships the plumbing and the first effect:
- `apps/site/public/fx/`: `bg-fx.js` (ASCII lens + grid displacement, ~18 KB) and `tune.js`, plus the vendored DialKit 2.1.0 build (`vendor/dialkit/`) and `vendor/canvas-ui/LICENSE.md`. Use the exact files and steps in `docs/rebuild/FX_ASCII.md`. Don't rewrite the shader.
- The home hero uses the `.stage` / `.bg` markup from that brief, and loads `bg-fx.js` as a plain deferred script, not bundled. The CSS background on `.bg` is the fallback image.
- **Any page, opened with `?tune`, shows the DialKit panel** for every effect on it. Values persist in the visitor's browser. Nick copies them and pastes them into the effect's `S` object. Without `?tune`, nothing from `vendor/dialkit/` loads.
- **Adding an effect** = drop a script in `fx/` that calls `tune(S, SCHEMA, { title })`. Document this in `fx/README.md` so Nick or an agent can add one in a few minutes.
- These effects are exempt from the "no full-page canvases" anti-goal and are excluded from the JS budget, because they load only after the first interaction or after 5s. They must keep the built-in fallbacks: no WebGL2 means the CSS background stays, reduced motion means a still frame, and they pause when off screen.
- Hero image: the orchestrator proposes one at Gate A (e.g. a real Orbital screen). Tune `ascii.paperColor` for both themes.
- Licence: keep the Canvas UI credit comment and `LICENSE.md`. Use the effect on the site only; never present it as a reusable component or labs download.

### Analytics
Replace GA4 (about 150KB, and it needs a GDPR consent banner because Nick is in Spain) with **Cloudflare Web Analytics** (about 1KB, cookieless). Decided.

### Budgets (enforced in CI from Phase 1)
| Route | Compressed JS on a cold visit (analytics included) | Other |
|---|---|---|
| Home, projects index, about, etc. | ≤ 30 KB | LCP ≤ 1.5 s median of 3 on a named mobile profile, CLS < 0.05 |
| Case study | ≤ 50 KB (one island) | same |
| Playground | ≤ 50 KB | posters only until play |
| Labs showcase | lazy islands, exempt | poster first, island loads on click or when in view |
Plus axe with zero violations, a keyboard and touch pass, and a reduced-motion path for every motion.

### Studio
1. **Phase 1 proves the round trip** on Orbital with local Keystatic: a gallery, a caption, a video poster and a lab reference go through import → edit → save → rebuild → a clean Git diff. Bulk migration starts only after this passes.
2. **Phase 2 (after launch)**: Keystatic for forms and MDX. Then a dev-only `/studio` route for the table view: sortable lists of projects, playground and labs; inline featured, visibility, status and order; drag to reorder; a missing-alt and broken-link report; "new lab from template". It writes files through Vite middleware. A small Worker handles presigned R2 uploads, which Keystatic can't do. Build it like a portfolio piece and write it up as a lab.
3. Hosted GitHub-mode editing is optional, only if Nick wants to edit from his phone.

## Phases and gates

**Order: 0 → 1 → Gate A → 3 → Gate C → 4 → Gate D (launch) → 2 → Gate B → 5 → Gate E.** Gate C only picks the direction. The Studio waits until the redesign is applied, so it's built on the final components. Launch doesn't wait on the Studio. Phase numbers are kept from v1. Each gate needs Nick's sign-off. Agents never skip one. Disagreements go in `DECISIONS.md`, but **anything touching hosting, the lab, the schema, privacy or stealth content stops for Nick.**

**Phase 0: Preflight and capture**
- Preflight:
  - Create the `rebuild/integration` worktree from `origin/main`, commit `docs/rebuild/`, `/CONTEXT.md` and `.gitignore` there, and record the base SHA. Don't reconcile or touch local `main`.
  - Probe that a delegate can read one Framer CMS row and one component source.
  - Record DNS read-only (including mail).
- Export the Projects, Playground and side-projects data to `MIGRATE_OUT`. Build a rerunnable import manifest: source ids, asset hashes, counts, unresolved fields, public/private flag, and a URL disposition for every old URL. One agent owns the manifest. Because the export is gitignored, it doesn't travel with commits: it lives at `MIGRATE_OUT`, and dependent delegates get that path as their fixture. The raw export, the full manifest, the contact sheet and the raw component sources all stay there. Phase 0 PRs commit only reviewed public derivatives.
- Media: download and hash images. List videos without uploading them. Build the playground contact sheet.
- Screenshots: **live public routes only** (no drafts or sandbox pages), at 390/810/1440 in both themes, into `docs/rebuild/parity/`. Captures of drafts, private content or unredacted stealth rows stay in `MIGRATE_OUT`.
- `INVENTORY.md`: content conflicts, the CV options, stealth flags, and the slugs of the 5 case-study projects.

**Phase 1: Fidelity port**
- Lock the Zod schemas first, with slugs, status and redirects frozen. Sol builds a minimal Astro + Keystatic scaffold. Then run the Studio round trip on Orbital. Then fan out on that app: CI and budgets ∥ tokens v1 ∥ migration sharded by slug (per-slug MDX files only; each aggregate JSON such as `playground.json` or `side-projects.json` has one owner). Templates start after tokens merge.
- Ship the `fx/` plumbing with the ASCII hero effect and `?tune` (see Live effects).
- Add the redirects (including `/invoice` and `/portfolio`), the canonical host, OG/meta, RSS, a real 404 that suggests the nearest match, `security.txt`, analytics, and CI budgets with Playwright, axe and a link check.
- Draft the v0 case studies per `CASE_STUDIES.md`, Orbital first.
- **Gate A (preview acceptance):** a preview URL plus a route-disposition report, verified redirects, HTTP status checks, budget results, and a visual similarity report. Nick approves the preview. **DNS does not change here.**

**Phase 3: Design bake-off** (needs Gate A **and** Nick's approval of the Orbital v0 draft; the other v0 drafts run alongside it)
- **GPT-6.2 Sol alone** writes `BAKEOFF_BRIEF.md` and assigns the directions. Nick approves it before contestants start. The brief covers the thesis, the invariants, real content and assets, **one approved Orbital decision fixture**, **2–3 fixture lab entries** in the `lab` schema (e.g. the spring A/B from the workbench), and **three distinct directions to explore** (one per contestant, e.g. *instrument panel* / *editorial print* / *terminal-native*).
- Contestants (parallel worktrees from one SHA, same time box): **Fable 5.2, Opus 5.5 and GPT-6.2 Astra**, at high effort. An optional fourth wildcard, Gemini 4 Neon, picks its own direction.
- **Slice, not a component quota:** the home opening (above the fold, both themes, 390 and 1440), the Orbital decision section with one working interaction, and the `/labs` index card (≤ 30 KB JS, poster first). Contestants may *add* MDX blocks (documented) but may not change existing fields.
- Judging:
  - Scripts measure budgets and a11y as **pass/fail**.
  - A **non-contestant judge (GPT-6.2 Sol)** scores anonymised screenshots and previews. It must find Nick's contribution, explain the decision, and operate the demo by keyboard. Distinctiveness is a written argument, not a weighted average.
  - The orchestrator doesn't score.
  - `/bakeoff` is a preview-only gallery.
- **Gate C:** Nick picks one direction and names what carries through the rest of the site.

**Phase 4: Apply the system, signature behaviours and launch**
- Expand the winner across all templates. The **winner's model** builds signature behaviours 1–5 and the ≤3 component ports. Publish the approved case studies. Write up `/colophon`.
- **Gate D (launch):** a prep-for-prod sweep and budgets green. Then a **separate cutover approval**: a DNS change plan, a rollback trigger, and DNS-restore steps written for Nick. Then post-cutover verification (redirects, canonical, mail, invoice, lab). **Framer is cancelled only with a separate OK after a 2-week fallback window.**

**Phase 2: Studio** (after launch, on the final schema and components)
- Keystatic plus the dev-only `/studio` table and the R2 upload Worker.
- **Gate B:** Nick edits a case study, uploads media, reorders, previews, publishes and reverts, all without help.

**Phase 5: Labs and sharing**
- A `/labs` showcase: each entry has a question, two presets, replay, a short explanation from Nick and a spec card (bytes, dependencies, reduced-motion behaviour, keyboard map). Entries deep-link into `lab.nickcollins.co` named presets. Start with "same component, two tunings" (a spring A/B from the workbench).
- Extend `workbench`'s existing `npm run new` scaffolder.
- Shared pages: a private repo, an `/s/[slug]` template, the client's name, an expiry banner, a changelog, and Access with an email OTP. The Access policy is written for Nick to apply.
- Decide whether to move the workbench, which needs a plan for browser-stored notebooks.
- **Gate E:**
  - A shared preset works.
  - An unlisted page is absent from the sitemap and search.
  - A signed-out visitor **cannot** fetch an Access page or its media by direct URL on any hostname.
  - Client A can't open client B's page or media.
  - An expired link fails.

## Model routing

**Changed 2026-12-15 (D21):** read every "Fable 5.2" below as Opus 5.5. Claude runs on the Personal account and Codex on Nco. Fable as a bake-off contestant is undecided.

Available models: Claude (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5), Codex (gpt-6.2-sol, gpt-6.2-astra, gpt-6.1-terra, gpt-6-luna) and Cursor (Grok 4.7, Composer 2.5, Gemini 4 Neon). Astra is the high-volume default, since Nick has the most tokens there. ∥ means the task runs in parallel.

| Phase · task | Model · effort | Why |
|---|---|---|
| **Orchestrator**: plan, schemas, integration, gates | Fable 5.2 · high (xhigh at gates) | Judgment; owns the contracts |
| P0 preflight, DNS/mail record, do-not-touch list | Fable 5.2 · medium | One wrong DNS assumption breaks mail |
| P0 Framer export + manifest ∥ | Astra · medium | Structured volume |
| P0 component source dump ∥ | Astra · low | Storage only |
| P0 screenshot harness ∥ | Sonnet 5.5 · medium (Astra runs it) | One careful script |
| P0 asset hash + playground contact sheet (after export) | Astra · medium | Volume |
| P0 redirect map | Astra drafts · medium; Sol reviews · high | Cheap draft, strong check |
| P0 INVENTORY.md | Fable 5.2 · high | Blocks migration |
| P1 Zod schemas | Fable 5.2 · high | Core contract, serial |
| P1 minimal Astro + Keystatic scaffold (serial, first) | Sol · high | Everything builds on it |
| P1 Keystatic round trip on Orbital (serial) | Sol · high | Settles where the editor ends and the build begins, before bulk work |
| P1 CI + budgets ∥ | Sol · high | Infrastructure |
| P1 tokens v1 ∥ | Opus 5.5 · high | Taste on a small surface |
| P1 templates ∥ (per route, after tokens merge) | Astra · medium | Volume against the tokens |
| P1 migration ∥ (per-slug MDX shards + one owner per aggregate JSON) | Astra · medium | Volume, one owner per file |
| P1 Playwright/axe/link check | Composer 2.5 or Sonnet · medium | Fast test writing |
| P1 parity QA | GPT-6.1 Terra · high | Fresh eyes on the rendered output |
| Case-study v0 drafts (later: interviews) | Opus 5.5 · high + my-writing-style + unslop | Voice; Nick skim-approves |
| P3 brief + assigning the 3 directions | GPT-6.2 Sol · high, then Nick approves | Neutral: Fable competes |
| P3 contestants ∥ | Fable 5.2, Opus 5.5, Astra · high (opt. Gemini 4 Neon) | Nick's requested comparison, plus a wildcard |
| P3 judge | GPT-6.2 Sol · high (Grok 4.7 as a non-voting second opinion) | Didn't design an entry |
| P3 `/bakeoff` gallery, screenshots, Lighthouse | Astra · medium | Mechanical |
| P4 apply the winner across templates | Winner's model · high; Astra · medium for rollout | Keeps the direction coherent |
| P4 signature behaviours + ≤3 component ports | Winner's model · high | Keeps the direction coherent |
| P4 Orbital rule demo (expands the winning slice) | Winner's model · high; Sol reviews the logic | Coherence; Sol checks correctness |
| P4 perf/a11y sweep, Gate D prep | Sonnet 5.5 · medium + scripts; Fable reviews | Mechanical, then a gate |
| P2 Keystatic config | Sonnet 5.5 · medium | Well-documented |
| P2 `/studio` table UI | Opus 5.5 · high | Interface craft; a portfolio piece in itself |
| P2 R2 upload Worker, write path | Sol · high | Infra; stale-edit handling |
| P5 labs showcase infra + spec cards | Sonnet 5.5 · high | Contract work |
| P5 Access, private content pipeline | Sol · high; Opus security review · high | Security |
| P5 Gate E acceptance | Terra · medium | Visitor journeys |

Not used by default: Haiku 5.5, GPT-6 Luna. They're the fallback for trivial scripts.

**Fleet rules:**
- One worktree per parallel agent, each opening a PR into `rebuild/integration`. Never push to `main`.
- Record a fresh integration SHA after each prerequisite merges, and branch dependents from it. All bake-off contestants share one post-migration SHA.
- Leave Nick's main checkout and uncommitted `workbench/` edits untouched: don't commit, stash or discard them. `rebuild/integration` lives in its own worktree, based on `origin/main`.
- At most 6 concurrent delegates.
- `STATUS.md` logs spend per phase.
- If a model is unavailable or rate-limited, pause *that* task and ask. Don't stall the others or substitute another model.

## Decisions (Nick, 2026-12-08)
1. **Hosting: Cloudflare.** The orchestrator chooses Workers Static Assets or Pages from Cloudflare's current guidance and logs the choice in `DECISIONS.md`. Vercel is out (lab and invoice stay there unchanged).
2. **Case studies:** see `CASE_STUDIES.md`. All three clients (Armstrong Operations, Skilling, Skiller Whale) are **fully public**: names, screens, metrics. Tradeify work is not on the site for now. It's the first planned use of shared pages (Phase 5).
3. **Stealth:** names public, descriptions not (D19).
4. **Analytics: Cloudflare Web Analytics.** Remove GA4.
5. **Drop the Google Calendar booking link.** The availability line becomes "Senior Design Engineer @ Tradeify · Open to conversations".
6. **Drop the 5 leftover collections.**
7. **Contact: email only.**
8. **name.com is the registrar only. Mail runs on Google Workspace.** Record the MX, SPF, DKIM and DMARC records and Google verification TXT records in Phase 0 preflight, and never change them. Every DNS plan has to show that mail is untouched.

Gate A answers (2026-12-15): `DECISIONS.md`, D18 to D22.

Already decided: **labs stay on `lab.nickcollins.co`** (per `workbench/ROADMAP.md`), with a curated `/labs` showcase on the main site.
