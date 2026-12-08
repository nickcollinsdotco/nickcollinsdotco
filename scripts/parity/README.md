# Parity harness

Captures the live Framer site and, later, the new build, then compares them.

```
cd scripts/parity
npm ci
npx playwright install chromium
npm run typecheck

npx tsx capture.ts                                   # full matrix, label "framer"
npx tsx capture.ts --resume                          # carry on after a failure or interrupt
npx tsx capture.ts --only about --viewport 390 --theme dark
npx tsx capture.ts --base http://localhost:4321 --label astro
npx tsx compare.ts framer astro [--min-score 0.99]
npx tsx export-public.ts --dry-run                   # orchestrator only, after reviewing images
npx tsx export-public.ts --label rebuild --fold-only # public fold images only
```

`--only` is repeatable. In Git Bash drop the leading slash (`about`, `home`), or MSYS rewrites it into a Windows path.
`capture.ts` exits 1 if any capture failed. Each capture is tried twice; `--resume` then redoes only failed, missing or changed ones.

## Output, and why it is outside the repo

Everything goes to `MIGRATE_OUT/parity/` (`MIGRATE_OUT` env var, else `nickcollinsdotco-migrate-out` beside the main checkout):

- `<label>/<route-slug>/<width>-<theme>.png` and `…-fold.png`
- `<label>/captures.json`: status, final URL, height, truncation, bytes, sha256, console errors, failed requests, unloaded media, settle time
- `report-<a>-vs-<b>/index.html`

The repo is public, and the home page has stealth rows whose scrambled names a mid-animation frame could expose.
The scripts refuse a `MIGRATE_OUT` inside the repo or a worktree. Only `export-public.ts` writes to `docs/rebuild/parity/`, as WebP, for routes with `public: true` in `routes.json` (`/` is `false`).
It replaces that label's folder, refuses more than 40 MB, and crops pages taller than WebP's 16,383px limit. **Look at every image before committing it.**

## Theme

On the live site:

1. By default the colour tokens follow `prefers-color-scheme` (CSS media query).
2. The `Theme_Switcher` toggle writes `localStorage.currentToggleState` (`light`/`dark`) and overrides the tokens with an inline style on `<body>`. It survives reloads.

The harness sets emulated `colorScheme` and both `currentToggleState` (Framer) and `theme` (rebuild) in localStorage. Then it asserts the effective body or root background luminance **and** the median luminance down both edges of the full-page PNG (dark < 0.25, light > 0.75). A failure is recorded as an error and no image is kept.

## What is done to the page

- DPR 1, locale `en-GB`, timezone `Europe/Madrid`, fresh browser context per capture, at least 1s between page loads.
- Analytics and the Framer editor bar are blocked.
- Scroll through in steps, wait for fonts, images, video data and a quiet network (capped), pause videos at 0, return to top.
- CSS/Web Animations disabled at screenshot time. Framer's rAF-driven ticker is pinned at its start.
- Full-page shots hide bottom-fixed elements (the dock and its blur), which would otherwise cover content mid-page. Fold shots keep them.
- Height capped at 20,000px (`truncated: true`), which affects `/playground`.
- `prefers-reduced-motion` is **not** forced.
- No mouse or keyboard input at all, on any page.

## Comparing

`pixelmatch` (threshold 0.1) rather than SSIM: the score is a plain share of matching pixels and comes with a diff image showing where. Area present on only one side counts as different.
A re-run of the same live page should score at least **0.999**. The first sample (`/about`, `/projects/orbital`) scored 0.99998 or higher.
A single shifted block makes everything below it mismatch, so read a low score on a tall page alongside the height note and the diff.

## Known flakiness

- A video that never loads changes the layout height. Check for `UNLOADED=` in the log, or `unloadedMedia > 0`, and re-run that capture.
- Autoplay videos are rewound to 0, but decoding can differ by a few pixels.
- The ticker pin relies on Framer's inline styles; it does nothing on another build.
- The footer year and any time-based or scrambled text will differ across days or runs.
- `/404` always logs one console error (its own 404 response).

`/projects/steelhat` is a 404 on the live site (`expectStatus: 404`); the real page is `/projects/steelhat-studio`.
