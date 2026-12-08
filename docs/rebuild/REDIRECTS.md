# URL dispositions

45 inventory entries and one apex redirect. The JSON records Framer's sitemap and robots observations. An empty observation is unknown.

- **10** keep
- **26** redirect
- **1** gone
- **5** never-public
- **3** pending-nick
- **1** unresolved

## Gate A decisions

- Approve the listed card redirects to matching IDs on the projects index, subject to the two Skilling choices below?
- Drop the `skilling-design-system` card and redirect its old URL to `/projects/skilling`?
- Drop the `skilling-rebrand` card and redirect its old URL to `/projects/skilling`?
- Is the project at `/projects/orbital-copy` confidential (private if yes, eligible for delisting if no)?
- Should `/projects/orbital-copy` return 404 after cutover? If no, specify its approved destination.
- Is the project at `/projects/orbital-long` confidential (private if yes, eligible for delisting if no)?
- Should `/projects/orbital-long` return 404 after cutover? If no, specify its approved destination.
- Is the project at `/projects/tradeify` confidential (private if yes, eligible for delisting if no)?
- Should `/projects/tradeify` return 404 after cutover? If no, specify its approved destination.

**Status proposal for review.** Use 308 for new redirects because the moves are permanent and 308 preserves the request method, consistent with D1 and the existing invoice redirect.

## keep

| Old URL | Rebuild |
|---|---|
| `/` | 200 |
| `/about` | 200 |
| `/contact` | 200 |
| `/playground` | 200 |
| `/projects` | 200 |
| `/projects/orbital` | 200 |
| `/projects/orbital-design-system` | 200 |
| `/projects/orbital-rule-engine` | 200 |
| `/projects/skiller-whale` | 200 |
| `/stack` | 200 |

## redirect

| Old URL | Rebuild |
|---|---|
| `/invoice` | 308 → `https://invoice.nickcollins.co/` |
| `/portfolio` | 308 → `/projects` |
| `/projects/alison-bethell-collins-design` | 308 → `/projects#alison-bethell-collins-design` |
| `/projects/armstrong-operations` | 308 → `/projects#armstrong-operations` |
| `/projects/deo-vr` | 308 → `/projects#deo-vr` |
| `/projects/dreamz` | 308 → `/projects#dreamz` |
| `/projects/edv` | 308 → `/projects#edv` |
| `/projects/hard-rock-bet` | 308 → `/projects#hard-rock-bet` |
| `/projects/instaslots` | 308 → `/projects#instaslots` |
| `/projects/kew-labs` | 308 → `/projects#kew-labs` |
| `/projects/new-century-education` | 308 → `/projects#new-century-education` |
| `/projects/pirateplay` | 308 → `/projects#pirateplay` |
| `/projects/redmenta` | 308 → `/projects#redmenta` |
| `/projects/redmenta-ux-audit` | 308 → `/projects#redmenta-ux-audit` |
| `/projects/revenuecat` | 308 → `/projects#revenuecat` |
| `/projects/skilling-design-system` | 308 → `/projects#skilling-design-system` |
| `/projects/skilling-onboarding-2.0` | 308 → `/projects/skilling` |
| `/projects/skilling-rebrand` | 308 → `/projects#skilling-rebrand` |
| `/projects/skilling-trader` | 308 → `/projects/skilling` |
| `/projects/steelhat-studio` | 308 → `/projects#steelhat-studio` |
| `/projects/study-smarter` | 308 → `/projects#study-smarter` |
| `/projects/szs` | 308 → `/projects#szs` |
| `/projects/the-entrepreneur` | 308 → `/projects#the-entrepreneur` |
| `/projects/vincent-demonchaux` | 308 → `/projects#vincent-demonchaux` |
| `/projects/winny` | 308 → `/projects#winny` |
| `https://nickcollins.co/` | 308 → `https://www.nickcollins.co/` |

## gone

| Old URL | Rebuild |
|---|---|
| `/404` | Exclude from the new sitemap. Serve the 404 page with HTTP 404. |

## never-public

| Old URL | Rebuild |
|---|---|
| `/home-backup` | 404 |
| `/sandbox/buena` | 404 |
| `/sandbox/dots` | 404 |
| `/sandbox/scanline` | 404 |
| `/sw-palette` | 404 |

## pending-nick

| Old URL | Rebuild |
|---|---|
| `/projects/orbital-copy` | Framer returns 200, noindex=true. Nick decides visibility and the old URL's fate. |
| `/projects/orbital-long` | Framer returns 200, noindex=true. Nick decides visibility and the old URL's fate. |
| `/projects/tradeify` | Framer returns 200, noindex=true. Nick decides visibility and the old URL's fate. |

## unresolved

| Old URL | Rebuild |
|---|---|
| `/projects/:Projects` | Framer CMS route template. No concrete project or recorded live status. Review before emitting any rule. |

## Route reservations

Checked against every manifest path. The CMS template describes project routing and is not a literal Skilling page. The sitemap itself exists on Framer, outside the manifest URL list.

| Path | Use | Collisions |
|---|---|---|
| `/projects/skilling` | New case study | None |
| `/labs` | Lab index | None |
| `/labs/<slug>` | One lab | None |
| `/colophon` | Colophon | None |
| `/cv.pdf` | Self-hosted CV | None |
| `/rss.xml` | RSS | None |
| `/sitemap.xml` | Retain the existing sitemap endpoint | None |
| `/.well-known/security.txt` | Security contact | None |
| `/s/*` | Worker only, outside the static build | None |
| `/studio` | Development only, HTTP 404 in production | None |
| `/bakeoff` | Preview only, excluded from production | None |

## Candidate `_redirects`

Apply at the assets layer after Gate A. Configure apex → www separately as a hostname redirect that preserves path and query. Publish a root `404.html` with `not_found_handling = "404-page"` for unknown paths. Exclude `/404` from the sitemap and verify the literal route returns 404 on preview.

```text
/invoice https://invoice.nickcollins.co/ 308
/portfolio /projects 308
/projects/alison-bethell-collins-design /projects#alison-bethell-collins-design 308
/projects/armstrong-operations /projects#armstrong-operations 308
/projects/deo-vr /projects#deo-vr 308
/projects/dreamz /projects#dreamz 308
/projects/edv /projects#edv 308
/projects/hard-rock-bet /projects#hard-rock-bet 308
/projects/instaslots /projects#instaslots 308
/projects/kew-labs /projects#kew-labs 308
/projects/new-century-education /projects#new-century-education 308
/projects/pirateplay /projects#pirateplay 308
/projects/redmenta /projects#redmenta 308
/projects/redmenta-ux-audit /projects#redmenta-ux-audit 308
/projects/revenuecat /projects#revenuecat 308
/projects/skilling-design-system /projects#skilling-design-system 308
/projects/skilling-onboarding-2.0 /projects/skilling 308
/projects/skilling-rebrand /projects#skilling-rebrand 308
/projects/skilling-trader /projects/skilling 308
/projects/steelhat-studio /projects#steelhat-studio 308
/projects/study-smarter /projects#study-smarter 308
/projects/szs /projects#szs 308
/projects/the-entrepreneur /projects#the-entrepreneur 308
/projects/vincent-demonchaux /projects#vincent-demonchaux 308
/projects/winny /projects#winny 308
```

## Open technical questions

- **Literal /404 — unverified on preview.** HTML handling may resolve this path to the root 404.html as an ordinary 200 asset. Test it separately from unknown paths. If it returns 200, serve the literal path with a Worker returning HTTP 404.
- **Fragments — verified.** A destination may include a fragment. Each approved card needs its slug as an HTML ID on the projects index. [Cloudflare redirects](https://developers.cloudflare.com/workers/static-assets/redirects/)
- **Dotted slug — verified in the matcher.** Exact source paths use a literal pathname lookup. A dot inside a segment is ordinary text. The asset handler also looks up the exact pathname and HTML variants. The old Onboarding URL needs only a redirect. End-to-end behavior for this slug is unverified until preview. [Matcher](https://github.com/cloudflare/workers-sdk/blob/5719ac1f935cccc5e6c52276a6d1ad9d2ae9c3da/packages/workers-shared/asset-worker/src/utils/rules-engine.ts) · [Asset handler](https://github.com/cloudflare/workers-sdk/blob/5719ac1f935cccc5e6c52276a6d1ad9d2ae9c3da/packages/workers-shared/asset-worker/src/handler.ts)
- **Trailing slash — verified.** Framer HEAD on 2026-12-08 returned 200 for `/about` and 308 to `/about` for `/about/`. Pin `assets.html_handling = "drop-trailing-slash"`. Cloudflare documents a 307 for automatic normalization. Exact code parity requires an explicit 308 slash rule if approved. [Cloudflare HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)
- **Case and query — verified for literal sources.** Matching uses the case-sensitive pathname. Query parameters cannot select a rule. The handler retains the incoming query unless the destination sets one, and puts the fragment last. [Cloudflare redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) · [Matcher](https://github.com/cloudflare/workers-sdk/blob/5719ac1f935cccc5e6c52276a6d1ad9d2ae9c3da/packages/workers-shared/asset-worker/src/utils/rules-engine.ts) · [Asset handler](https://github.com/cloudflare/workers-sdk/blob/5719ac1f935cccc5e6c52276a6d1ad9d2ae9c3da/packages/workers-shared/asset-worker/src/handler.ts)
- **Asset precedence — verified.** A matching redirect wins even when the asset exists, including for `/portfolio`. Worker-served requests bypass these asset rules. [Cloudflare redirects](https://developers.cloudflare.com/workers/static-assets/redirects/)

## Reproduce

```sh
node scripts/migrate/redirects/build.mjs
node scripts/migrate/redirects/check.mjs --completeness
node scripts/migrate/redirects/check.mjs --base https://www.nickcollins.co
```

The live check compares the rebuild contract with Framer, so card redirects and other new moves should fail there. Draft paths are skipped on the live host. Pending decisions are observed without a pass verdict. On 2026-12-08, 13 checks passed (including invoice and apex), 24 new redirects still served 200, and four rows had open decisions. The literal CMS template returned 404. The apex is a separate production check at cutover. Use the preview origin to test draft 404s before then.
