# Tokens v1

The design-token layer for the rebuilt site: a fidelity port of the Framer site's design language, cleaned up and named by role. Files: `apps/site/src/styles/tokens.css` (the tokens), `base.css` (element defaults), `fonts.css` (faces and fallbacks). Phase 1 templates and the Phase 3 bake-off build on these.

**Before → after.** 105 Framer colour styles → 10 palette values and 19 semantic colours. 22 text styles → 9 sans sizes and 4 mono label sizes. 27 font families referenced → 2 shipped.

## How the reduction worked

The export says what styles *exist*; it doesn't say which ones the site *uses*. Usage came from the live site's published CSS (the 8 public routes, fetched 2026-12-08): every Framer colour style compiles to a `--token-<id>` custom property, so counting references beyond each page's own definitions separates the used from the defined. 19 of 105 colour styles are referenced by anything. Text styles were matched the same way, through the preset classes on rendered text. The parity captures then confirmed each value where it lands (sampled pixels are cited below).

Three findings shaped the result:

1. **Framer's "White N" and "Black N" ladders are one ink and one paper at fixed opacities, named for dark mode.** "White 100" is black text in light mode. They collapse to `--color-text` and `--color-surface`, and every other neutral is `color-mix()` of the ink: 75% secondary text, 50% muted, 25% faint and strong rules, 10% hairlines and fills.
2. **About 70 styles are template leftovers**: four numbered blue and grey ramps, success/error/issue sets, and light-only "Extras". None is referenced on a live page.
3. **Framer text-style breakpoints are offset by one band.** The export lists a value against `minWidth: 1440`, but the live CSS applies it from 1025 to 1439px. The base value is the ≥1440 value. Every size below was read from the live CSS, not the export's labels.

## Using the tokens

- **Two tiers.** `--palette-*` holds raw values and is referenced only inside `tokens.css`. Components and templates use the semantic names only.
- **Theming.** Colours are written once with `light-dark()`, which follows the used `color-scheme`. `:root` declares `color-scheme: light dark`, so the visitor's `prefers-color-scheme` decides by default. `<html data-theme="light">` or `"dark"` pins it; a toggle only has to set that attribute. Any element can set `color-scheme: dark` itself (the lab's instrument cards, say) and every semantic colour flips inside it.
- **Zero specificity.** `base.css` wraps every selector in `:where()`, so a template's single class always wins.
- **Breakpoints** can't be custom properties. Framer's bands are `<700`, `700–1024`, `1025–1439` and `≥1440`. Templates should prefer the fluid tokens and container queries over reintroducing these.
- **Motion** tokens collapse to `0s` under `prefers-reduced-motion: reduce`. `base.css` also stops any animation or transition that doesn't use them.

## Token list

### Colour (19)

Translucent tokens are shown as ink percentages, with the colour they make on `--color-surface` in brackets.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--color-surface` | `#ffffff` | `#000000` | Page background; also `--color-on-accent` |
| `--color-surface-panel` | `#d8d8d8` | `#212121` | Footer panel, device frames |
| `--color-surface-translucent` | surface 75% | surface 75% | Sticky nav, the badge over thumbnails |
| `--color-fill` | ink 10% (`#e6e6e6`) | ink 10% (`#1a1a1a`) | Pill and chip fill, expanded rows, inline code |
| `--color-text` | `#000000` | `#ffffff` | Primary text, the ink |
| `--color-text-secondary` | ink 75% (`#404040`) | ink 75% (`#bfbfbf`) | Running copy, captions, definition labels |
| `--color-text-muted` | ink 57% (`#6e6e6e`; Framer has 50%, raised for contrast, D14) | ink 50% (`#808080`) | Nav links, large secondary headings (see contrast) |
| `--color-text-faint` | ink 25% (`#bfbfbf`) | ink 25% (`#404040`) | Disabled or decorative text only (fails contrast) |
| `--color-border` | ink 10% | ink 10% | Hairlines, card outlines, row dividers |
| `--color-border-strong` | ink 25% | ink 25% | Section rules, progress track, form controls |
| `--color-accent` | `#0011ff` | `#ffee00` | Yeller: current nav item, links, primary button, selection |
| `--color-on-accent` | `#ffffff` | `#000000` | Text and icons on the accent |
| `--color-focus` | `#0011ff` | `#ffee00` | Focus ring (derived, see below) |
| `--color-mark` | `#ffee00` | `#ffee00` | The ◔ ◡ ◔ smiley mark, yellow in both themes |
| `--color-status-live` | `#ffee00` | `#ffee00` | Side-project status dot |
| `--color-status-beta` | `#2b4bff` | `#2b4bff` | Status dot |
| `--color-status-alpha` | `#2dd4bf` | `#2dd4bf` | Status dot |
| `--color-status-wip` | `#ff5500` | `#ff5500` | Status dot |
| `--color-status-stealth` | `#525252` | `#525252` | Status dot |

Palette (10): `--palette-black #000`, `-white #fff`, `-blue #0011ff`, `-yellow #ffee00`, `-grey-light #d8d8d8`, `-grey-dark #212121`, `-grey #525252`, `-orange #ff5500`, `-teal #2dd4bf`, `-cobalt #2b4bff`.

### Type

Families: `--font-sans` (Open Sauce Sans, metric-matched fallback, Arial), `--font-mono` (Geist Mono, metric-matched fallback, `ui-monospace`). Weights: `--font-weight-regular` 400, `-medium` 500, `-bold` 700 (only `<strong>` in running text).

Fluid sizes run in a straight line from the 390px value to the 1440px value and hold at both ends.

| Token | 390 | 1440 | Weight | Leading | Tracking | Role |
|---|---:|---:|---|---|---|---|
| `--font-size-display` | 120 | 300 | 500 | `solid` 1 | tight | The 404 numeral, giant one-liners |
| `--font-size-title` | 36 | 72 | 500 | `tight` 1.1 | tight | Project title, "Back to top" |
| `--font-size-heading` | 26 | 48 | 500 | `snug` 1.2 | tight | Page `h1`, section titles |
| `--font-size-subheading` | 24 | 32 | 500 | `snug` 1.2 | tight | Case-study sections ("Challenges") |
| `--font-size-lead` | 18 | 24 | 400 | `snug` 1.2 | normal | Lead paragraphs |
| `--font-size-item` | 16 | 20 | 400/500 | `normal` 1.3 | normal | List-row and card titles |
| `--font-size-body` | 18 | 18 | 400 | `relaxed` 1.4 | tight | Running text |
| `--font-size-small` | 14 | 16 | 400/500 | `relaxed` 1.4 | tight | Card descriptions; nav and buttons at 500 |
| `--font-size-caption` | 14 | 14 | 400 | `relaxed` 1.4 | tight | Figure captions |
| `--font-size-label-l` | 20 | 20 | 400 mono | `snug` 1.2 | tight | `[VIEW PROJECT]` |
| `--font-size-label` | 16 | 16 | 400 mono | `snug` 1.2 | tight | Buttons, the badge on thumbnails |
| `--font-size-label-s` | 14 | 14 | 400 mono | `normal` 1.3 | tight | Dates, meta |
| `--font-size-label-xs` | 12 | 12 | 400 mono | `relaxed` 1.4 | tight | Fine meta, status pills |

**The mono label style** is `--font-mono`, a `--font-size-label*` step, `--tracking-tight` and `text-transform: uppercase`. Every Framer mono style is uppercase. Tracking tokens: `--tracking-tight` −0.02em, `--tracking-normal` 0. Leading tokens: `--leading-solid` 1, `-tight` 1.1, `-snug` 1.2, `-normal` 1.3, `-relaxed` 1.4.

How the fluid lines sit against Framer's steps (px):

| Token | 390 | 810 (Framer) | 1200 (Framer) | 1440 |
|---|---:|---:|---:|---:|
| display | 120 | 192 (200) | 259 (300) | 300 |
| title | 36 | 50 (40) | 64 (58) | 72 |
| heading | 26 | 35 (36) | 43 (48) | 48 |
| subheading | 24 | 27 (24) | 30 (32) | 32 |
| lead | 18 | 20 (20) | 23 (24) | 24 |
| item | 16 | 18 (18) | 19 (20) | 20 |
| small | 14 | 15 (14) | 16 (16) | 16 |

### Space, shape, motion

| Token | Value | Source |
|---|---|---|
| `--space-3xs` … `--space-5xl` | 2, 4, 8, 12, 16, 24, 32, 40, 80, 120, 240 px (in rem) | Gaps and paddings in the live CSS |
| `--space-gutter` | 16 → 40 px, fluid | Page padding: `0 16px` on phone, `0 40px` on desktop |
| `--radius-xs` … `--radius-xl` | 4, 8, 12, 16, 24 px | 12 project cards and buttons, 16 case-study images, 24 photo strip, 4 focus |
| `--radius-pill` | 999px | Pills, status chips, theme switch |
| `--border-width` | 1px | Every border on the site |
| `--border-width-focus` | 2px | Derived |
| `--shadow-popover` | `0 1px 2px rgb(0 0 0/.08), 0 12px 32px rgb(0 0 0/.16)` | Side-projects hover preview |
| `--duration-fast` | 150ms | Colour and opacity changes (side-projects list) |
| `--duration-base` | 200ms | Small transforms (side-projects arrow) |
| `--duration-slow` | 400ms | Framer's default spring for variant and hover states |
| `--ease-standard` | `ease` | Paired with fast |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Side-projects arrow and preview |
| `--ease-spring` | `linear(…)`, 21 stops | Framer spring `{duration: 0.4, bounce: 0.2}`, sampled |

Snapped on the way in: 10px gaps (Framer's stack default) → 8 or 12; 20 → 24; 48 → 40; 10px overlay radius → 12; 15px (half a 30px switch) and 130px → pill; 180ms image fades → 150ms.

## Where the plan's stated facts differ

| Plan says | Export and screens say |
|---|---|
| Open Sauce Sans 400/500 | Also **700**: every text style maps `<strong>` to Open Sauce Sans Bold, and /about and Orbital use it ("My focus is on durable UI…"). Shipped. |
| Tracking −0.02 to −0.04em | Only **−0.02em and 0** are in use. −0.04em appears only on Heading 1 and Heading 4, neither used. |
| Display sizes 160–300px | **Heading 1 (160px) is unused.** The display size in use is 300px (120px on phone), on the 404 page only. Orbital's title is 72px; "Back to top" is 80px. |
| Geist Mono labels 12–20px | Matches: 12, 14, 16, 20, all uppercase. |
| Yeller #0011FF / #FFEE00 | Matches exactly (`/Colors/Yeller`). Two unused variants exist: a non-flipping blue and an inverse yellow/blue. |
| Status pills use a coloured dot | Matches, but the dot colours live in the side-projects code component, not in Framer styles. LIVE is `#FFE500` there (Yeller's `#FFEE00` by a hair) and WIP is `#FF5A00` (Framer's Orange `#FF5500` by a hair); both snapped. Stealth is Grey 5 `#525252`, not the component's default purple. |
| Footer is a grey panel | Matches: "White 10 NOTRANS", `#d8d8d8` light and `#212121` dark (sampled at 217 and 33 in the captures). |
| Neutral black/white | Matches. The only near-neutrals in use are the panel greys and the stealth grey. |
| (not stated) | The ◔ ◡ ◔ mark is yellow in **both** themes; it's an image, not the accent. Neither font has the ◔ ◡ glyphs, so text uses of the smiley fall back to a system font. |

## Contrast (WCAG 2.2, computed)

Translucent tokens are composited over the background first. Text thresholds: 4.5:1 normal, 3:1 large (24px+, or 18.66px+ bold). Non-text (borders, focus, dots): 3:1.

| Foreground | On | Light | Dark |
|---|---|---|---|
| `text` | `surface` | 21.00 AAA | 21.00 AAA |
| `text-secondary` | `surface` | 10.41 AAA | 11.45 AAA |
| `text-muted` | `surface` | 3.98 AA large only | 5.28 AA |
| `text-faint` | `surface` | 1.83 fail | 2.02 fail |
| `accent` | `surface` | 8.32 AAA | 17.48 AAA |
| `text` | `panel` | 14.73 AAA | 16.10 AAA |
| `text-secondary` | `panel` | 8.48 AAA | 9.57 AAA |
| `text-muted` | `panel` | 3.68 AA large only | 5.04 AA |
| `text-faint` | `panel` | 1.79 fail | 2.28 fail |
| `accent` | `panel` | 5.84 AA | 13.40 AAA |
| `text` | `fill` | 16.75 AAA | 17.49 AAA |
| `text-secondary` | `fill` | 9.16 AAA | 10.20 AAA |
| `text-muted` | `fill` | 3.80 AA large only | 5.22 AA |
| `text-faint` | `fill` | 1.81 fail | 2.27 fail |
| `accent` | `fill` | 6.64 AA | 14.56 AAA |
| `on-accent` | `accent` | 8.32 AAA | 17.48 AAA |
| `text` | `accent` | 2.52 fail | 1.20 fail |
| `border` (non-text) | `surface` | 1.25 below 3:1 | 1.20 below 3:1 |
| `border-strong` (non-text) | `surface` | 1.83 below 3:1 | 2.02 below 3:1 |
| `focus` (non-text) | `surface` | 8.32 pass 3:1 | 17.48 pass 3:1 |
| `border` (non-text) | `panel` | 1.24 below 3:1 | 1.36 below 3:1 |
| `border-strong` (non-text) | `panel` | 1.79 below 3:1 | 2.28 below 3:1 |
| `focus` (non-text) | `panel` | 5.84 pass 3:1 | 13.40 pass 3:1 |
| `status-live dot` (non-text) | `fill` | 1.04 below 3:1 | 14.56 pass 3:1 |
| `status-beta dot` (non-text) | `fill` | 4.71 pass 3:1 | 2.96 below 3:1 |
| `status-alpha dot` (non-text) | `fill` | 1.48 below 3:1 | 9.40 pass 3:1 |
| `status-wip dot` (non-text) | `fill` | 2.56 below 3:1 | 5.46 pass 3:1 |
| `status-stealth dot` (non-text) | `fill` | 6.23 pass 3:1 | 2.24 below 3:1 |
| `mark` (non-text) | `fill` | 1.04 below 3:1 | 14.56 pass 3:1 |

**Failures and the smallest fix for each.** None of these is applied; they need the owner's call.

1. **`--color-text-muted` in light mode: 3.98:1 on surface, 3.68 on panel, 3.80 on fill.** It passes for large text, which covers its Framer uses as 24–48px secondary headings and lead lines. It fails for nav links (16px) and any small muted text. Smallest fix: light-mode ink **57%** instead of 50% (4.5:1 on all three surfaces), keeping dark at 50%. Alternative: keep 50% and restrict the token to large text, moving small muted text to `--color-text-secondary`.
2. **`--color-text-faint` fails everywhere (1.8–2.3:1).** On the live site it colours the current page's link in the footer. Fix: use `--color-text-muted` (or the accent) for the current link and keep faint for disabled text, which WCAG exempts.
3. **Text on the accent must use `--color-on-accent`.** `--color-text` on the accent is 2.52:1 (black on blue) and 1.20:1 (white on yellow). The live site gets this right; the token pair makes it hard to get wrong.
4. **Yeller never meets the wrong background as long as it flips.** Yellow on white is 1.20:1 and blue on black 2.52:1. That's why the two non-flipping Framer variants were dropped, and why `--color-mark` (fixed yellow) is for the drawn mark only, never for text.
5. **Form control borders: `--color-border-strong` is 1.83:1 (light) and 2.02:1 (dark).** Framer's input border was worse (4% ink). The only form on the live site isn't migrated, so this matters once a form appears. Smallest fix: a control-border token at ink 42% light and 35% dark (3:1 on surface).
6. **Status dots in some themes are below 3:1 against the pill** (yellow 1.04 and teal 1.48 in light; cobalt 2.96 and stealth 2.24 in dark). Every pill also prints its status in text, so the dot isn't the only carrier and WCAG 1.4.11 doesn't apply. If a dot ever stands alone, give it a 1px `--color-border-strong` ring.
7. Focus: the accent ring passes everywhere (5.84:1 minimum).

## Derived values

| Token | Derived from | Why |
|---|---|---|
| `--color-focus` | `--color-accent` | Framer had no focus colour; its input focus border (24% ink) is 1.8:1. The accent is 5.8:1 or better on every surface. |
| `--border-width-focus` | 2 × `--border-width` | A 1px ring is hard to see; 2px meets WCAG 2.4.13's guidance. |
| `--color-on-accent` | `--color-surface` | Matches the live button and selection (Framer's selection colour is Black 100 on Yeller). |
| `--color-text-secondary/-muted/-faint`, `--color-border*`, `--color-fill` | `color-mix()` of `--color-text` | Same values as Framer's ladder, so a theme only defines ink and paper. |
| `--color-surface-translucent` | `color-mix()` of `--color-surface` at 75% | Framer's "Black 75". |
| `--ease-spring` | Framer spring `{duration 0.4, bounce 0.2}` | Solved as motion does (damping ratio 0.8, stiffness ≈ 506, damping ≈ 36, 1.5% overshoot) and sampled at 21 points over 400ms. |
| Fluid `clamp()` sizes | Framer's 390 and 1440 values | One line instead of four steps. Most land within 5px of Framer at 810 and 1200; the outliers are display at 1200 (259 vs 300) and title at 810 (50 vs 40). See the table. |
| Fallback font metrics | The fonts' hhea metrics and English-weighted average advance vs Arial and Courier New | Stops the swap from reflowing. Open Sauce Sans sets 10% wider than Arial. |

## Mapping: colour styles (105)

Ids are the first 8 characters of each Framer style id; several styles share a name.

| Framer style | Id | Light | Dark | Became |
|---|---|---|---|---|
| Black | 62d5ebd4 | `rgb(255,255,255)` | `rgb(0,0,0)` | `--color-surface` (duplicate of Black 100) |
| White | 5fde730a | `rgb(0,0,0)` | `rgb(255,255,255)` | `--color-text` (duplicate of White 100) |
| Extras/Border | 4ad2450b | `rgba(0,0,0,0.02)` | `rgba(255,255,255,0.06)` | dropped: 2% and 6% ink, used as a link's current colour and one shadow, effectively invisible; merged into `--color-border` |
| Input/Input Fill | efbe759a | `rgba(0,0,0,0.04)` | `rgba(255,255,255,0.04)` | dropped: contact form only, which isn't migrated |
| Input/Input Border | bc0dc324 | `rgba(0,0,0,0.04)` | `rgba(255,255,255,0.04)` | `--color-border` (4% → 10%; contact form only) |
| Input/Input Placeholder | 46fcdfa9 | `rgba(0,0,0,0.48)` | `rgba(255,255,255,0.48)` | `--color-text-muted` (48% → 50%, off by a hair) |
| Input/Input Border (Focus) | 3633f5d4 | `rgba(0,0,0,0.24)` | `rgba(255,255,255,0.24)` | `--color-border-strong` (24% → 25%, off by a hair) |
| Yeller | cce8dd83 | `rgb(0,17,255)` | `rgb(255,238,0)` | `--color-accent`; `--color-focus` |
| White (Difference) | ca1e8363 | `rgb(0,0,0)` | `rgb(255,255,255)` | dropped: unused; duplicate of White 100 |
| Extras/Text | fb9205ac | `rgb(36,39,40)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/1 | 419394a1 | `#050505` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Grey 70 | db479d56 | `rgb(179,179,179)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Grey | a287c8b5 | `rgba(97,97,97,0.8)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/12 | 20608b9f | `#FFFFFF` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Black | ee5ab480 | `rgb(0,0,0)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Bright Azure 12% | 21dbad28 | `rgba(33,158,242,0.12)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Bright Azure 6% | 5e517400 | `rgba(33,158,242,0.06)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/White | 85f7a6a0 | `rgb(255,255,255)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Royal Blue | 3a8ad126 | `rgb(33,88,242)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Charcoal Navy | fcf0ceda | `rgb(5,16,23)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Gunmetal 4% | aef3e717 | `rgba(33,34,44,0.04)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Light Grey | df7b7aa1 | `rgb(161,161,161)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/White | 3ef014c9 | `rgb(255,255,255)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Dark Grey | b1106767 | `rgb(68,68,68)` | (light only) | dropped: unused, light-only (template leftover) |
| White 100 | bc915c0a | `rgb(0,0,0)` | `rgb(255,255,255)` | `--color-text` |
| White 75 | 18f05aad | `rgba(0,0,0,0.75)` | `rgba(255,255,255,0.75)` | `--color-text-secondary` |
| White 50 | bcaca52c | `rgba(0,0,0,0.5)` | `rgba(255,255,255,0.5)` | `--color-text-muted` |
| White 25 | 8cc3ff00 | `rgba(0,0,0,0.25)` | `rgba(255,255,255,0.25)` | `--color-border-strong`; `--color-text-faint` where it coloured text |
| White 10 | d6d655d2 | `rgba(0,0,0,0.1)` | `rgba(255,255,255,0.1)` | `--color-border` and `--color-fill` |
| Extras/white 50 | 6b60c4fa | `rgba(255,255,255,0.5)` | (light only) | dropped: unused, light-only (template leftover) |
| Extras/Primary | 769b2b36 | `rgb(26,26,26)` | `rgb(242,242,242)` | dropped: unused; near-duplicate of `--color-text` |
| Extras/Secondary | 0f0ae4b9 | `rgb(77,77,77)` | `rgb(153,153,153)` | dropped: unused |
| Orange | 2a54f3f7 | `rgb(255,85,0)` | (light only) | `--color-status-wip` (component's `#FF5A00` is off by a hair) |
| Extras/Gray 2 | b70bda9a | `rgb(230,230,230)` | `rgb(33,33,33)` | dropped: unused; near-duplicate of `--color-fill` |
| Blue | 2dfa6678 | `rgb(0,17,255)` | `rgb(0,17,255)` | dropped: unused; a non-flipping copy of the light accent |
| White 0 | 09f1bca4 | `rgba(0,0,0,0)` | `rgba(255,255,255,0)` | dropped: fully transparent; use `transparent` |
| Black 100 | b8abad5c | `rgb(255,255,255)` | `rgb(0,0,0)` | `--color-surface` |
| Black 75 | fbaf8978 | `rgba(255,255,255,0.75)` | `rgba(0,0,0,0.75)` | `--color-surface-translucent` |
| Black 50 | 5b56ebdf | `rgba(255,255,255,0.5)` | `rgba(0,0,0,0.5)` | dropped: unused |
| Black 25 | f1608ada | `rgba(255,255,255,0.1)` | `rgba(0,0,0,0.1)` | dropped: named 25 but holds 10%; only the hairline round the media badge on thumbnails, derive from `--color-surface` if kept |
| Green | 8c97ed8c | `rgb(60,218,100)` | (light only) | dropped: unused, light-only (template leftover) |
| Red | 901c37e4 | `rgb(255,34,68)` | (light only) | dropped: unused, light-only (template leftover) |
| Black 10 | 58ae30a7 | `rgba(255,255,255,0.1)` | `rgba(0,0,0,0.1)` | dropped: unused; duplicate value of Black 25 |
| 100 | 3f7399b3 | `rgb(227,227,227)` | `rgb(227,227,227)` | dropped: unused numbered ramp (template leftover) |
| 25 | a21c5608 | `rgb(250,250,250)` | `rgb(250,250,250)` | dropped: unused numbered ramp (template leftover) |
| 50 | c53d836b | `rgb(237,237,237)` | `rgb(237,237,237)` | dropped: unused numbered ramp (template leftover) |
| Grey 3 | 134b41a5 | `rgb(144,153,180)` | (light only) | dropped: unused, light-only (template leftover) |
| Dark | bac47cd4 | `rgb(29,29,29)` | (light only) | dropped: unused, light-only (template leftover) |
| Black | ddc5475e | `rgb(0,0,0)` | (light only) | dropped: unused, light-only (template leftover) |
| 900 | 03ef9514 | `rgb(5,35,82)` | `rgb(5,35,82)` | dropped: unused numbered ramp (template leftover) |
| 500 | d543838f | `rgb(0,99,252)` | `rgb(0,99,252)` | dropped: unused numbered ramp (template leftover) |
| 900 | 61e5ee56 | `rgb(15,15,15)` | `rgb(15,15,15)` | dropped: unused numbered ramp (template leftover) |
| 0 | 2546f2ec | `hsl(0,0%,100%)` | `rgb(255,255,255)` | dropped: unused numbered ramp (template leftover) |
| Grey 5 | 30e5c1c6 | `rgb(82,82,82)` | (light only) | `--color-status-stealth` (stealth dot samples at this value) |
| 50 | 7fb6806d | `rgb(243,244,255)` | `rgb(243,244,255)` | dropped: unused numbered ramp (template leftover) |
| 700 | 4cfb3a28 | `rgb(19,19,22)` | (light only) | dropped: unused, light-only (template leftover) |
| 500 | aa00c859 | `rgb(66,66,66)` | `rgb(66,66,66)` | dropped: unused numbered ramp (template leftover) |
| Grey 1 | 4d563ca3 | `rgb(244,245,247)` | (light only) | dropped: unused, light-only (template leftover) |
| Yeller | ac71e3d7 | `rgb(255,238,0)` | (light only) | `--color-mark` (the style is unused; the smiley's fill samples at this value) |
| Blue Yellow | e9990400 | `rgb(255,238,0)` | `rgb(0,17,255)` | dropped: unused inverse accent; would put yellow on white at 1.2:1 |
| Black | cfe25430 | `rgb(0,0,0)` | (light only) | dropped: unused, light-only (template leftover) |
| White | e16847f2 | `rgb(255,255,255)` | (light only) | dropped: unused, light-only (template leftover) |
| 70 | 0e272a57 | `rgb(102,102,102)` | (light only) | dropped: unused, light-only (template leftover) |
| Black | be079bad | `rgb(0,0,0)` | (light only) | dropped: unused, light-only (template leftover) |
| Black | 274613e3 | `rgb(0,0,0)` | (light only) | dropped: unused, light-only (template leftover) |
| White | 625de51c | `rgb(255,255,255)` | (light only) | dropped: unused, light-only (template leftover) |
| Yeller 25 | 46018cda | `rgba(0,17,255,0.15)` | `rgba(255,238,0,0.15)` | dropped: unused; named 25 but holds 15% |
| White | d974d4d6 | `rgb(255,255,255)` | (light only) | dropped: unused, light-only (template leftover) |
| Grey 4 | 5c7816cf | `rgb(122,129,149)` | (light only) | dropped: unused, light-only (template leftover) |
| 25 | dc55e48b | `rgb(22,142,252)` | `rgb(22,142,252)` | dropped: unused numbered ramp (template leftover) |
| 50 | 30a2020f | `rgb(10,124,227)` | `rgb(10,124,227)` | dropped: unused numbered ramp (template leftover) |
| 100 | 87b08e3f | `rgb(14,104,186)` | `rgb(14,104,186)` | dropped: unused numbered ramp (template leftover) |
| 200 | cbd4eafe | `rgb(16,84,146)` | `rgb(16,84,146)` | dropped: unused numbered ramp (template leftover) |
| 300 | 7c334638 | `rgb(16,65,109)` | `rgb(16,65,109)` | dropped: unused numbered ramp (template leftover) |
| 400 | a692ed7e | `rgb(15,55,91)` | `rgb(15,55,91)` | dropped: unused numbered ramp (template leftover) |
| 500 | d10da0bd | `rgb(1,46,87)` | `rgb(1,46,87)` | dropped: unused numbered ramp (template leftover) |
| 600 | 2d14ca6a | `rgb(9,31,52)` | `rgb(9,31,52)` | dropped: unused numbered ramp (template leftover) |
| 700 | fb8278db | `rgb(4,17,29)` | `rgb(4,17,29)` | dropped: unused numbered ramp (template leftover) |
| 800 | 6223d853 | `rgb(0,0,0)` | `rgb(0,0,0)` | dropped: unused numbered ramp (template leftover) |
| 900 | 79e28f7e | `rgb(0,0,0)` | `rgb(0,0,0)` | dropped: unused numbered ramp (template leftover) |
| 25 | bf8ae041 | `rgb(183,211,255)` | `rgb(183,211,255)` | dropped: unused numbered ramp (template leftover) |
| 50 | 1729a0a6 | `rgb(149,189,252)` | `rgb(149,189,252)` | dropped: unused numbered ramp (template leftover) |
| 100 | bdcb8fde | `rgb(117,168,246)` | `rgb(117,168,246)` | dropped: unused numbered ramp (template leftover) |
| 200 | b6b2535a | `rgb(88,147,238)` | `rgb(88,147,238)` | dropped: unused numbered ramp (template leftover) |
| 300 | d65c68a2 | `rgb(61,127,229)` | `rgb(61,127,229)` | dropped: unused numbered ramp (template leftover) |
| 400 | 5260c3cc | `rgb(48,117,223)` | `rgb(48,117,223)` | dropped: unused numbered ramp (template leftover) |
| 600 | 3e7727d1 | `rgb(30,95,194)` | `rgb(30,95,194)` | dropped: unused numbered ramp (template leftover) |
| 700 | b7d28386 | `rgb(24,82,173)` | `rgb(24,82,173)` | dropped: unused numbered ramp (template leftover) |
| 800 | 8ca922d5 | `rgb(13,58,129)` | `rgb(13,58,129)` | dropped: unused numbered ramp (template leftover) |
| Coral Orange | a98a3e37 | `rgb(253,132,111)` | (light only) | dropped: unused, light-only (template leftover) |
| Ray Yellow | 478fe018 | `rgb(255,227,128)` | (light only) | dropped: unused, light-only (template leftover) |
| Turquoise | a2e9c0c2 | `rgb(18,230,222)` | (light only) | dropped: unused, light-only (template leftover) |
| Electric Aqua | a25900c0 | `rgb(123,247,255)` | (light only) | dropped: unused, light-only (template leftover) |
| Success 1 | f9a5c018 | `rgb(2,135,80)` | (light only) | dropped: unused, light-only (template leftover) |
| Success 2 | 8a43a34b | `rgb(3,152,85)` | (light only) | dropped: unused, light-only (template leftover) |
| Success 3 | d22c9416 | `rgb(108,233,166)` | (light only) | dropped: unused, light-only (template leftover) |
| Success 4 | 9f41d779 | `rgb(246,254,249)` | (light only) | dropped: unused, light-only (template leftover) |
| Error 1 | 937c3ca0 | `rgb(191,50,39)` | (light only) | dropped: unused, light-only (template leftover) |
| Error 2 | b39cc2a2 | `rgb(253,162,155)` | (light only) | dropped: unused, light-only (template leftover) |
| Error 3 | cbd9da55 | `rgb(254,208,205)` | (light only) | dropped: unused, light-only (template leftover) |
| Error 4 | e5791945 | `rgb(255,251,250)` | (light only) | dropped: unused, light-only (template leftover) |
| Issue | 1bad2616 | `rgb(253,185,9)` | (light only) | dropped: unused, light-only (template leftover) |
| Grey 2 | ffe2c21f | `rgb(211,216,229)` | (light only) | dropped: unused, light-only (template leftover) |
| White 10 NOTRANS | b247478b | `rgb(216,216,216)` | `rgb(33,33,33)` | `--color-surface-panel` |
| 5 | 55dc2061 | `rgb(240,248,255)` | (light only) | dropped: unused, light-only (template leftover) |

## Mapping: text styles (22)

Sizes are Framer's values in band order: ≥1440 / 1025–1439 / 700–1024 / <700.

| Framer style | Family, weight | Sizes (px) | Leading, tracking | Became |
|---|---|---|---|---|
| Heading 1 | Sans 500 | 160 / 130 / 100 / 48 | 1, −0.04em | dropped: unused on every live page |
| Heading 1b | Sans 500 | 104 / 80 / 60 / 82 | 1.1–1.25, −0.04em to −1.2em | dropped: unused; its −1em and −1.2em tracking are typos |
| Heading 2 | Sans 500 | 48 / 48 / 36 / 26 | 1.2, −0.02em | `--font-size-heading` |
| Heading 2b | Sans 500 | 72 / 58 / 40 / 36 | 1.1, −0.02em | `--font-size-title` |
| Heading 3 | Sans 500 | 36 (≥2560) / 32 / 32 / 24 / 24 | 1.2, −0.02em | `--font-size-subheading` (36 only above 2560px; capped at 32) |
| Heading 4 | Inter 700 | 22 | 1.4, −0.04em | dropped: unused, and not a site family |
| Span – 300px | Sans 500 | 300 / 300 / 200 / 120 | 1, −0.02em | `--font-size-display` |
| Span – 80px | Sans 500, uppercase | 80 / 80 / 56 / 40 | 1.2, −0.02em | merged into `--font-size-title` (within 10%; one use, "Back to top") |
| Body – 40px | Sans 400 | 40 / 40 / 32 / 26 | 1.2, −0.02em | merged into `--font-size-heading` at 400 (one use, the other "Back to top") |
| Body – 36px | Sans 400 | 36 / 36 / 28 / 24 | 1.2, −0.02em | dropped: unused |
| Body – 24px | Sans 400 | 24 / 24 / 20 / 18 | 1.2, 0 | `--font-size-lead` |
| Body – 20px | Sans 400 | 20 / 20 / 18 / 16 | 1.3, 0 | `--font-size-item` |
| Body – 20px Bold | Sans 500 | 20 / 20 / 18 / 16 | 1.3, 0 | `--font-size-item` + `--font-weight-medium` |
| Body – 18px | Sans 400 | 18 | 1.4, −0.02em | `--font-size-body` |
| Body – 16px | Sans 400 | 16 / 16 / 14 / 14 | 1.4, −0.02em | `--font-size-small` |
| Body – 16px (Nav) | Sans 500 | 16 / 16 / 16 / 14 | 1.4, −0.02em | `--font-size-small` + `--font-weight-medium` |
| Body – 14px | Sans 400 | 14 | 1.4, −0.02em | `--font-size-caption` |
| Body – 12px | Sans 400 | 12 | 1.2, −0.02em | dropped: unused |
| Mono – 20px | Geist Mono 400, uppercase | 20 | 1.2, −0.02em | `--font-size-label-l` |
| Mono – 16px | Geist Mono 400, uppercase | 16 | 1.2, −0.02em | `--font-size-label` |
| Mono – 14px | Geist Mono 400, uppercase | 14 | 1.3, −0.02em | `--font-size-label-s` |
| Mono – 12px | Geist Mono 400, uppercase | 12 | 1.4, −0.02em | `--font-size-label-xs` |

Fragment Mono (the side-projects table) maps to Geist Mono, per INVENTORY.md. The other referenced families (Inter, Geist, Manrope, EB Garamond, Material Icons and so on) come from templates, drafts or code components and are dropped.

## Fonts

| File | Size | Licence | Source |
|---|---:|---|---|
| `public/fonts/open-sauce-sans/open-sauce-sans-400-latin.woff2` | 10.8 KB | SIL OFL 1.1, `OFL.txt` beside it | [marcologous/Open-Sauce-Fonts](https://github.com/marcologous/Open-Sauce-Fonts) at `1747e44`, `fonts/ttf/OpenSauceSans-Regular.ttf`, v1.478 |
| `…/open-sauce-sans-500-latin.woff2` | 10.9 KB | same | same repo, `OpenSauceSans-Medium.ttf` |
| `…/open-sauce-sans-700-latin.woff2` | 11.0 KB | same | same repo, `OpenSauceSans-Bold.ttf` |
| `public/fonts/geist-mono/geist-mono-400-latin.woff2` | 8.4 KB | SIL OFL 1.1, `OFL.txt` beside it | [vercel/geist-font](https://github.com/vercel/geist-font) release v1.9.2, `GeistMono/ttf/GeistMono-Regular.ttf`, v1.900 |

Total 41 KB. Both licences were read from the font's own repository and the fonts' `name` tables; neither declares a Reserved Font Name, so subsetting and keeping the family names is allowed. Subset with fontTools 4.67: `pyftsubset <ttf> --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+2215,U+25D4,U+25D5,U+25E1,U+FEFF,U+FFFD" --flavor=woff2 --layout-features=kern,liga,calt,ccmp,locl,mark,mkmk,tnum,case --no-hinting --desubroutinize`. Only Geist Mono 400 ships: no other mono weight shows on a live page. The layout preloads the two Open Sauce Sans weights that render above the fold (400, 500).

Fallbacks: `Open Sauce Sans Fallback` is local Arial (or Liberation Sans, Helvetica) at `size-adjust: 109.98%`, `ascent-override: 90.93%`, `descent-override: 21.55%`, with a separate bold face so `<strong>` doesn't synthesise. `Geist Mono Fallback` is local Courier New at `size-adjust: 100%` (both are 0.6em monospaced), `ascent-override: 100.52%`, `descent-override: 29.5%`.

## Base layer

`base.css` sets a reset; document type (`--font-size-body`, 1.4, −0.02em) on `--color-surface`; headings (`h1` heading, `h2` subheading, `h3` lead weight 500, `h4–h6` item); a 24px flow gap between blocks (the paragraph gap on /about) and 40px before headings (Framer's heading paragraph spacing); accent links that turn to ink on hover; a 2px accent focus ring; accent selection; `dt` as the mono label; captions in secondary text; `details`, `figure`, tables and form controls. The one small use of muted text in the base layer is `::placeholder`, which inherits failure 1 until it's settled.

## Bake-off: what contestants may change

**Keep (invariants):** Open Sauce Sans and Geist Mono; the Yeller pair `#0011FF`/`#FFEE00` and the fact that it flips; `color-scheme` + `light-dark()` theming with the `data-theme` override; the semantic token *names* (templates already use them); the ink-ladder structure; reduced-motion collapse; WCAG AA for every text pairing.

**May change:** any semantic value except the accent (surfaces, panel greys, ladder percentages, status hues); the type scale's sizes, leadings and fluid ranges; space, radius and motion values; `base.css` defaults. They may **add** tokens, in the semantic tier, documented here.

**May not:** rename or delete a semantic token (alias it instead), reference `--palette-*` from a component, add a third tier, add colours that aren't derived from the palette, or introduce JavaScript for theming.

## Open questions for the owner

1. *(Applied by the orchestrator as D14, pending the owner's veto.)* Light-mode muted text: **raise to 57% ink** so it passes at every size, **or keep 50%** and allow it only for large text?
2. Footer's current-page link: **muted** (passes once fixed) **or accent**?
3. BETA dot: **keep the component's `#2B4BFF`**, or **snap to Yeller blue `#0011FF`** (one fewer primitive, but BETA then reads as the accent in light mode)?
4. Definition labels (`dt`, the case-study meta rail): **mono uppercase** as in the instrument thesis (current default), **or sans 14px muted** as the live Orbital page has them?
5. "Back to top": **title size (72)** as merged, **or keep the live 80px uppercase** as its own display step?
