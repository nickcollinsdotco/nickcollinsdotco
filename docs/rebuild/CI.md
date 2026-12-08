# Site CI

Site CI runs on pull requests into any branch and on pushes to `rebuild/integration` when `apps/site/**` or the workflow changes. The single Ubuntu job uses Node from `apps/site/.node-version` and runs `npm ci`, `check`, `build`, `test`, `budgets` and `lighthouse` in `apps/site`. The job installs the Chromium revision pinned by Playwright before Lighthouse. The end-to-end step is present with `if: false` until the suite lands.

## Budgets

The [Budgets and Live effects sections](PLAN.md#budgets-enforced-in-ci-from-phase-1) define the cold-visit allowance. [D3](DECISIONS.md#d3--lcp-gate-is-lab-measured) defines the Lighthouse measurement. Route classes and representatives live in [budgets.json](../../apps/site/budgets.json).

| Class | First matching glob | Brotli limit | Lighthouse representative |
| --- | --- | ---: | --- |
| Case study | `/projects/*` | 50,000 B | `/projects/orbital` |
| Playground | `/playground` | 50,000 B | `/playground` |
| Labs | `/labs` or `/labs/*` | Exempt | `/labs` |
| Standard | `/**` | 30,000 B | `/` |

The glob `*` matches a single segment. The checker uses extensionless paths and fails if a built HTML page falls through the list. KB means 1,000 bytes. A page at its byte limit passes. Labs still get byte totals and must pass the other static checks.

### Static checks

- The checker parses HTML for executable scripts, script preloads and prefetches, module preloads, Astro island entry and renderer URLs, inline event handlers and inline frame documents. It follows static imports and re-exports in modules and follows literal dynamic imports in both classic scripts and modules. It counts inline code and charges each distinct external request URL once per page, keeping query strings and dropping fragments. JSON-LD and other inert script data are ignored.
- Scripts must resolve to a file in the build on the canonical origin. Use root-relative or relative URLs so the same files work on localhost. A missing file, third-party origin, unsupported URL, bare module specifier, import map or HTML base URL fails the check. Speculation rules are rejected because they can fetch whole pages and their scripts outside the route graph.
- Every image needs an `alt` attribute. Empty `alt` is allowed for decoration. Every video needs a non-empty `poster`, explicit `preload="none"` and no `autoplay` attribute.
- The production tree may contain no root route or directory at `/s`, `/keystatic`, `/studio` or `/bakeoff`. Their extensionless HTML equivalents also fail. The checker reports the reserved namespace without opening its files. The tree must contain HTML and use regular files with one output per canonical HTML route.
- Keep `/fx/` out of HTML script sources, preloads, prefetches, and the discovered import graph. The browser fetches `<script defer src="/fx/…">` during page load, so it fails. Count a small loader in the regular budget and have it insert the effect after the first interaction or at five seconds, whichever comes first. Keep DialKit URLs out of markup and inline script literals and load them from the separate loader only after checking for `?tune`.

The byte check compresses each script separately using Brotli quality 11 and gzip level 9. Gzip is reported for comparison. Inline code shares the HTML response in practice, so its independent compressed size is an estimate. Literal dynamic imports and Astro island entry points are charged even when their execution is conditional. JavaScript that constructs URLs, creates workers, injects scripts or loads a separate frame needs review, as the checker cannot infer its runtime requests. Review the effect loader's timing, the DialKit query check and the labs' poster-first lazy behaviour. The checker cannot establish that a poster is visually correct or count case-study islands as the plan's one-island rule intends.

The plan includes analytics in the allowance. The current gate requires any analytics script to be first-party and built with the site. Cloudflare-injected analytics and HTTP response-header preloads are outside the build and need separate measurement.

### Lighthouse

Each available representative gets three mobile runs at 360 × 640 with DPR 2, simulated slow 4G (150 ms RTT, 1,638.4 Kbps) and 4× CPU slowdown. The median must be at most 1,500 ms LCP and below 0.05 CLS. All three samples must be valid. Missing representatives are reported as skipped. Lighthouse uses loopback HTTP with extensionless HTML, known trailing-slash aliases, and a real 404 for `/404`, `/404.html` and unknown paths, following the [routing decisions](DECISIONS.md#d12--redirect-and-routing-settings-from-sols-review-of-the-redirect-map). The server tests static routing only. CDN redirects, caching, response compression and production network conditions are outside this run.

Five local repetitions on the four-page Windows scaffold passed. Median LCP ranged from 752.4 to 753.0 ms on home and from 1,127.5 to 1,128.0 ms on Orbital. CLS was zero in all 30 samples. Individual LCP samples reached 827.3 ms and 1,205.1 ms respectively. The full command took about 36 to 41 seconds per repetition. Playground and labs were absent.

## Run locally

From `apps/site`, using the Node version in `.node-version`:

```sh
npm ci
npm run check
npm run build
npm test
npm run budgets
npx playwright install chromium
npm run lighthouse
```

`npm test` exercises the checker against temporary synthetic builds. Run the budget command against the real build before submitting changes. A failure shows the route, limit and the largest contributors, with line and column for inline code. An invalid measurement or failed Lighthouse threshold shows the available median and all three samples. GitHub displays both summaries in the job and stores only `budgets.json`, `budgets.md` and `lighthouse.json` from `dist-report/`. Leave that generated folder out of Git.

## Scope

CI checks the public static build and uses no configured secrets or private export. The stealth guard runs locally through Git hooks using patterns outside the repo ([D6](DECISIONS.md#d6--stealth-guard-local-hooks-patterns-outside-the-repo)). The [Keystatic round trip](ROUNDTRIP.md) runs locally with a browser, with private data confined to the separate real-import step. CI leaves deployments, the workbench, parity tooling and private sharing to their own workflows. Axe, interaction and redirect coverage belong to the separate end-to-end work.
