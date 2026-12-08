# Site plumbing

`SITE_ENV=preview` is the default. `SITE_ENV=production` enables production redirects and robots rules. The shared build module rejects other values. Preview responses carry `X-Robots-Tag: noindex`. Unlisted HTML and the 404 page carry a robots meta tag in both builds.

## Files and routing

| Output | Source |
|---|---|
| `_redirects` | `redirect-map.json`, with status overrides from its `previewStatus` fields |
| `_headers` | Asset policies and SHA-256 hashes of the two approved inline scripts as emitted in HTML |
| `404.html` | Astro's 404 page, with suggestions built from public HTML routes and legacy redirect sources |
| `sitemap.xml` and children | Emitted public HTML, grouped into pages and project pages, with canonical production URLs |
| `robots.txt` | Preview disallows all crawling. Production allows it and advertises the sitemap |
| `rss.xml` | Public case studies ordered by timeline end, then start where there is no end. Ongoing studies sort first and undated studies last |
| `/.well-known/security.txt` | RFC 9116 contact and canonical URL on the production host, English, with expiry one calendar year from build time |

The public build checks the map's recorded manifest digest against the reviewed digest. The local completeness command recomputes that digest from the original export. When the source manifest changes, review the regenerated map and update the reviewed digest together. [Redirect map and completeness checks](REDIRECTS.md)

The file contains 62 exact-path rules, including 34 generated slash aliases and two 200 rewrites. Preview emits 42 × 307 and 18 × 308. Production emits 60 × 308. The longest line is 84 characters. Cloudflare allows 2,000 static and 100 dynamic rules, with 1,000 characters per line. This build emits zero dynamic rules. Cloudflare checks exact rules before dynamic rules and takes the first match. An authored redirect takes precedence over a physical asset and automatic HTML handling. Sources are case-sensitive paths. A destination query overrides the incoming query. Otherwise the incoming query is preserved, with the destination fragment last. [Cloudflare redirects](https://developers.cloudflare.com/workers/static-assets/redirects/)

Astro emits `file` format and canonical links without trailing slashes. The assets runtime uses `drop-trailing-slash`, which returns 307 for an automatic HTML alias. The reviewed slash aliases go directly to their mapped destinations. The 200 rules for `/404` and `/404.html` rewrite to an absent reserved path, so `404-page` serves the root 404 document with status 404. `/404/` takes one 308 hop to `/404`. The two invoice paths go directly to the external invoice host. Apex to www is a separate hostname rule for cutover and preserves path and query. [HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) · [Custom 404 pages](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/#custom-404-pages)

## Response headers

| Header | Purpose |
|---|---|
| `X-Robots-Tag: noindex` | Keeps preview responses out of search indexes when crawlers retrieve them |
| `Content-Security-Policy` | Denies unspecified sources and framing with `frame-ancestors 'none'`. Allows local scripts and hashes for the theme and 404 scripts. Allows local styles, fonts, images and media. Astro emits inline styles. The media directive grants only the two reviewed Framer video URLs for the project thumbnails, whose stills are local |
| `Referrer-Policy: strict-origin-when-cross-origin` | Sends only the origin on cross-origin HTTPS navigations |
| `X-Content-Type-Options: nosniff` | Prevents browsers from guessing script and style types |
| `Permissions-Policy` | Disables camera, microphone and geolocation |
| `Cache-Control: public, max-age=31536000, immutable` | Caches fingerprinted `/_astro/` assets and fonts for one year. Change a font's URL when its bytes change |

There are three path patterns, against a limit of 100, with a 2,000-character line limit. The longest line is 456 characters. The wildcard matches the original request path. Local Wrangler 4.171.1 applied it to both redirects and 404 responses, in line with the asset handler attaching custom headers after routing. The redirect takes precedence for status and location. The loopback server uses the same rules for Lighthouse and end-to-end checks. Cloudflare supplies edge cache, validation and compression behaviour. [Cloudflare headers](https://developers.cloudflare.com/workers/static-assets/headers/) · [Asset handler](https://github.com/cloudflare/workers-sdk/blob/main/packages/workers-shared/asset-worker/src/handler.ts)

## Open map decisions

- `/playground` is marked kept, but the page awaits the owner's decision on the playground file shape. Its alias still returns 308 to `/playground`, which currently returns 404.
- D15 withholds the `instaslots` card until a cleared image is supplied. The redirects still land on the projects page with their reviewed fragment, which currently has no matching ID. If the card stays withheld, a redirect to the project index without the fragment needs the owner's approval.
- These are named build and preview-probe exceptions. If either page or anchor appears while its exception is active, the build and preview probe fail so the exception can be removed. The production probe keeps the reviewed expectations.

## Verify on the preview

- Inspect the live `workers.dev` responses for the top-level page, a redirect, a missing path and an asset. All must carry `X-Robots-Tag: noindex`, and `robots.txt` must disallow all crawling. Check that the generated control files return 404.
- Run the redirect probe. Confirm edge GET and HEAD behaviour for both 404 rewrites, the single slash hop, the dotted slug, query and fragment ordering, and the two invoice URLs. Confirm the projects index IDs and the two named exceptions. If `/portfolio` ever has a physical asset, verify the authored rule still wins.
- Check the live 404 has the custom body and a working suggestion. Confirm the theme switch and the 404 script run with the delivered CSP. Inspect the cache headers on a font and an Astro asset, as well as a revalidation response. The edge can affect headers and caching independently of the local asset runtime.
- Open the sitemap children, RSS and security contact on the actual hostname to verify Cloudflare serves each file and its content type. The URLs inside them intentionally use the canonical production origin. Confirm that the temporary hostname exposes only public-repo content.
- The apex rule and injected analytics belong to cutover verification on the production hostname.

## Analytics

The build contains no analytics script or legacy Google tag. The owner can enable automatic Cloudflare Web Analytics for the production hostname at cutover. The shipped CSP blocks the injected beacon. Before enabling it, allow the documented beacon URL in `script-src` and the same-origin RUM endpoint in `connect-src`. Measure the delivered beacon's compressed bytes against the cold-visit JS budget because the static build's byte check cannot see edge injection. [Cloudflare Web Analytics setup](https://developers.cloudflare.com/web-analytics/get-started/#sites-proxied-through-cloudflare) · [CSP for the beacon](https://developers.cloudflare.com/web-analytics/faq/)
