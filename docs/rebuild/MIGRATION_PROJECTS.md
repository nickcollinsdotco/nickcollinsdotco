# Project migration

25 public entries from 27 visible source rows. The two Skilling rows form one case study. One card awaits a clean thumbnail.

| Slug | Kind | Status | Visibility | Image files | Held fields | Omissions |
|---|---|---|---|---:|---:|---|
| `orbital` | case-study | shipped | public | 4 | 4 | Thumbnail and Images 3, 4 and 5 held. Image 1 supplies the thumbnail. |
| `orbital-rule-engine` | case-study | shipped | public | 19 | 5 | Thumbnail and Featured 5, 6, 8 and 9 held. Featured 1 supplies the thumbnail. Flow 1 and Flow 2 are absent from the live page. |
| `orbital-design-system` | case-study | shipped | public | 5 | 2 | Thumbnail and Image 3 held. Image 1 supplies the thumbnail. |
| `deo-vr` | card | wip | public | 2 | 0 | Timeline empty. |
| `steelhat-studio` | card | shipped | public | 2 | 0 | Timeline empty. |
| `hard-rock-bet` | card | shipped | public | 1 | 0 | Timeline empty. |
| `skiller-whale` | case-study | shipped | public | 1 | 0 | The source sentence supplies the body. No numbered image. Timeline empty. |
| `redmenta` | card | shipped | public | 1 | 0 | None. |
| `study-smarter` | card | info | public | 1 | 0 | Timeline empty. |
| `skilling` | case-study | shipped | public | 7 | 0 | Onboarding supplies frontmatter. Trader follows under its own heading. Trader long description contains placeholder characters. |
| `revenuecat` | card | info | public | 1 | 0 | Timeline empty. |
| `edv` | card | shipped | public | 1 | 0 | Timeline empty. |
| `redmenta-ux-audit` | card | shipped | public | 1 | 0 | Timeline empty. |
| `szs` | card | wip | public | 1 | 0 | Timeline empty. |
| `new-century-education` | card | shipped | public | 1 | 0 | None. |
| `skilling-rebrand` | card | shipped | public | 1 | 0 | Template client omitted. |
| `skilling-design-system` | card | shipped | public | 1 | 0 | Template client omitted. |
| `the-entrepreneur` | card | shipped | public | 1 | 0 | Timeline empty. |
| `armstrong-operations` | card | shipped | public | 1 | 0 | Timeline empty. |
| `kew-labs` | card | shipped | public | 1 | 0 | None. |
| `dreamz` | card | shipped | public | 1 | 0 | Timeline empty. |
| `instaslots` | card | shipped | held | 0 | 1 | Only thumbnail shows a partial personal email address. Timeline empty. |
| `pirateplay` | card | shipped | public | 1 | 0 | Timeline empty. |
| `winny` | card | shipped | public | 1 | 0 | Timeline empty. |
| `alison-bethell-collins-design` | card | shipped | public | 1 | 0 | Timeline empty. |
| `vincent-demonchaux` | card | shipped | public | 1 | 0 | Timeline empty. |

Run `npm ci` in `apps/site`, then `node scripts/migrate/import/projects.mjs` from the repository root with FFmpeg on PATH. The review files pin the accepted public copy and image bytes. Recheck changed source material before updating a digest.

## Source fields

Status follows the CMS for both Redmenta and Study Smarter. Orbital uses the shipped label displayed on its page. Its own quarter range supplies the timeline. Orders are consecutive in ascending CMS order, retaining the exported order for ties. Rule Engine repeats the four Orbital sections on the live page and retains them here pending separate editorial approval.

Empty optional values are omitted. Empty timeline objects and arrays follow the editor format. All summaries fit within 240 characters. Both button fields are empty across these rows. Team is excluded throughout. The two Skilling placeholder client values are excluded. Cards have empty bodies. The three hidden rows have no output.

## Media review

Production has 58 files, 39,982,680 bytes on disk and 38,911,888 bytes across distinct Git blobs. Two public CDN videos supply the Deo VR and Steelhat Studio posters. Both MP4 index records lack local bytes. The importer downloads the indexed URLs, verifies their reviewed SHA-256 digests and extracts the first frame with less than 98% near-black pixels. Each poster occupies both thumbnail image fields in the editor.

Images within the size limit retain their source bytes. Resized PNGs use lossless WebP at 2,400 pixels on the long edge. No selected image is an animated GIF.

| Slug | Held fields | Reason |
|---|---|---|
| `orbital` | 0 Thumbnail, Image 4, Image 5 | Identifiable version history or comments. |
| `orbital` | Image 3 | Personal profile with banking and contact details, previously withheld in the round trip. |
| `orbital-rule-engine` | 0 Thumbnail, Gallery Featured 5, 8, 9 | Identifiable history, greeting or screenshots of those screens. |
| `orbital-rule-engine` | Gallery Featured 6 | Account email outside the example domain. |
| `orbital-design-system` | 0 Thumbnail, Image 3 | Identifiable comments or account email. |
| `instaslots` | 0 Thumbnail | Partial personal email address. |

No committed image relies on treating a readable personal name as demo data. Public client brands, owner credits and the public sports partnership are visible in their source artwork.

## Alternative text to replace

The following fields use the source project title and image position.

| Slug | Fields |
|---|---|
| `deo-vr` | thumbnail |
| `edv` | thumbnail |
| `hard-rock-bet` | thumbnail |
| `orbital-rule-engine` | thumbnail, Gallery Featured 1–4 and 7, Gallery Pre Results 1–11, Gallery Post Results 1–3 |
| `revenuecat` | thumbnail |
| `steelhat-studio` | thumbnail |
| `study-smarter` | thumbnail |
| `szs` | thumbnail |
| `vincent-demonchaux` | thumbnail |

## Owner choices

- For Instaslots, supply a clean image, approve a redaction, or drop the card.
- For other withheld screenshots, supply cleared replacements or keep the current omissions.
- Keep the two thumbnail videos on the public CDN or approve self-hosting.

## Privacy scan

The scan uses whole-word, case-insensitive matches against the branch diff from its merge base with the integration branch, including file names, diff headers and context. All 30 private Team fields contribute to the search vocabulary of 52 distinct words of four or more letters.

| Match group | Count | Affected slugs |
|---|---:|---|
| Public client identifiers | 29 | `alison-bethell-collins-design`, `vincent-demonchaux` |
| Owner credits | 22 | `alison-bethell-collins-design`, `armstrong-operations`, `dreamz`, `kew-labs`, `new-century-education`, `orbital-design-system`, `pirateplay`, `redmenta`, `redmenta-ux-audit`, `skiller-whale`, `skilling`, `skilling-design-system`, `skilling-rebrand`, `the-entrepreneur`, `winny` |
| Removed | 59 | Qualifying word occurrences excluded from visible source Team fields. No body sentence or caption required removal for a colleague reference. |

The diff contains zero private email addresses found in the export and zero unapproved Team-word hits.
