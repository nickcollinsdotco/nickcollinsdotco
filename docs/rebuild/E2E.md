# End-to-end suite

`npm run test:e2e` in `apps/site` tests the built site in `dist/`, served on localhost by `serveBuild` (the same URL rules Lighthouse uses). Any request to another origin is blocked, so the run needs no network and no private data. It is a plain Node script on the Playwright library: [`run.mjs`](../../apps/site/tests/e2e/run.mjs).

## Discovery

Pages come from `readBuild(dist)`: every HTML file is a page and gets every check. Adding a page needs no edit here. Visibility comes from `visibility` in the frontmatter of `src/content/<collection>/<slug>/index.mdx`, mapped to `/<collection>/<slug>`, plus any built page that carries `noindex`. Link rules come from [`redirect-map.json`](redirect-map.json).

## Checks

A failure is named `<check>:<rule>`, with the page and a structural selector.

| Check | Asserts | Why |
| --- | --- | --- |
| `smoke` | At 390×844 and 1440×900: status 200 (404 for `/404` and for unknown paths, which serve the 404 page), one `<h1>`, a title unique across pages, `<html lang>`, one `<main>`, canonical equal to `https://www.nickcollins.co` plus the route, no console errors, page errors, failed or third-party requests, no horizontal scroll at 390 with `<details>` closed or open | A page that is broken, duplicated or overflowing is caught before review |
| `indexing` | `delisted` is not built. `unlisted` has `noindex`, is linked from no list page (any page that is not a content entry's own page) and is in no sitemap or RSS file. A hidden card has no anchor in a list | The [visibility rules](PLAN.md#content-model) |
| `axe` | No violations of WCAG 2.0 to 2.2 A and AA or best practice, at both sizes, in five variants: light, dark, `data-theme="light"` on a dark system, `data-theme="dark"` on a light system, and reduced motion. `<details>` closed and open | Tokens use both the media query and the attribute, and the attribute must win |
| `keyboard` | Tab reaches every focusable element in DOM order, each with a changed outline or box-shadow, on screen and not covered, with no trap and no positive `tabindex`. A skip link comes first and moves focus to `<main>`. `<details>` toggles with Enter and Space, range inputs move with arrows, every `<video>` has `controls`, a poster, `preload="none"` and no autoplay | WCAG 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 2.4.11 |
| `touch` | At 390 with touch, every link and control is at least 24×24 CSS px, except a link inside a line of text | WCAG 2.5.8. The spacing exception is deliberately not applied |
| `links` | Internal URLs resolve to a built file or a served new route; fragments match an id on the target page; no redirect sources, trailing slashes, `.html`, apex or `http` forms, or `/keystatic`, `/studio`, `/bakeoff`, `/s`. External URLs are `https` or `mailto:`, well formed, not on booking or file-sharing hosts, with `rel="noopener"` on `target="_blank"` | Frozen URLs, and PLAN.md decisions 5 and 7 |

A served new route passes even while it is unbuilt (`/cv.pdf`, `/colophon`), and its fragment is not checked until the page exists.

## Run and debug

```sh
npm ci
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:e2e:selftest
```

`E2E_PAGES=/,/projects` limits the browser checks to those routes (link and indexing checks still cover everything). `E2E_HEADED=1` shows the browser. Results are written to `dist-report/e2e.json` and `e2e.md`, including every external URL, which is listed and never fetched. CI uploads both and adds the Markdown to the job summary.

The self-test builds a tiny synthetic site with one planted defect per rule family, checks that each is caught on the right page, that a clean page reports nothing, and that the known-failures logic works. Run it after changing the suite. CI does not run it.

If `axe:color-contrast` reports dark text against white, give `html` or `body` an explicit `background`: axe cannot see the browser's dark canvas.

Link heights follow font metrics, so touch results can differ by a few pixels between Windows and the Linux runner. CI is the reference: set targets with a minimum size rather than relying on line height.

## Known failures

[`known-failures.json`](../../apps/site/tests/e2e/known-failures.json) holds `{ check, page, reason, owner }`. `check` is `<check>:<rule>`, `page` is a route or `*`.

- A listed failure is reported and does not fail the run.
- A listed failure that now passes fails the run, so the entry is deleted with the fix.
- `*` means every built page fails the rule. When some pages are fixed, replace it with entries for the pages that still fail.
- An entry without a reason, owner or rule is invalid and fails the run.

An entry hides every failure of that rule on that page, so keep them few. While `touch:target-size` is listed under `*`, new small targets are only visible in the report.

## Time

Four pages take about 10 s on a four-core Windows machine; the self-test's 24 pages take about 32 s. Pages run four at a time (fewer on smaller machines) and cost about 6 to 10 s of one worker each, so 30 pages should take 1 to 1.5 minutes and 100 pages 3 to 4. Most of that is the 10 to 20 axe passes per page. If it grows too slow, run the full matrix on one page per template and light and dark only on the rest.

## Not covered

- Firefox, WebKit, real devices, zoom and text-size settings.
- Screen-reader output and the quality of alt text and headings.
- Whether external links work.
- Redirects, headers and status codes on Cloudflare itself.
- Keyboard use inside video controls, lab iframes and future islands.
- Whether motion stops under reduced motion, and contrast of focus indicators.
- Visual regressions.

## At the redesign

Add 200% zoom and 320 px reflow, a no-running-animations check under reduced motion, the theme toggle's own keyboard and persistence behaviour, focus indicator contrast, behaviour tests for the Orbital rule demo (including with JavaScript off), a WebKit pass, and screenshots per template.
