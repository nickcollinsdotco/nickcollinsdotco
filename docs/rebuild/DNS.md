# DNS record (read-only)

Captured 2026-12-08 from public resolvers (1.1.1.1). Nothing was changed. Public lookups can't list a zone, so this covers the names we know about. **Before any cutover plan, Nick exports the full zone from Cloudflare** (DNS → Records → Export) into `MIGRATE_OUT/dns-zone-export.txt` and the plan is diffed against it.

Authority: Cloudflare (`amber.ns.cloudflare.com`, `amos.ns.cloudflare.com`). Registrar: name.com. No DNSSEC (no DS at the registry). No CAA records.

## Do not touch: mail (Google Workspace)

Every DNS plan must show these byte-for-byte unchanged.

| Name | Type | Value | TTL |
|---|---|---|---|
| `nickcollins.co` | MX | `1 aspmx.l.google.com` | 300 |
| `nickcollins.co` | MX | `5 alt1.aspmx.l.google.com` | 300 |
| `nickcollins.co` | MX | `5 alt2.aspmx.l.google.com` | 300 |
| `nickcollins.co` | MX | `10 alt3.aspmx.l.google.com` | 300 |
| `nickcollins.co` | MX | `10 alt4.aspmx.l.google.com` | 300 |
| `nickcollins.co` | TXT (SPF) | `v=spf1 a mx ~all` | 300 |
| `_dmarc.nickcollins.co` | TXT | `v=DMARC1; p=none; rua=mailto:992da846009b423fa7e8f902dbe915f8@dmarc-reports.cloudflare.net` | 300 |
| `nickcollins.co` | TXT | `google-site-verification=Kd7L7pFD5y15j4VwpIqLWNKZGCv5MTDDUegsbyv3iDo` | 300 |
| `nickcollins.co` | TXT | `google-site-verification=PH3f5QT87BXLgqBntj8uiVTvwJy84kyWGiTdyZy7SrY` | 300 |

**DKIM:** not visible from public lookups (selectors can't be listed). The zone export settles which selector is in use; that record joins this table.

## Do not touch: other

| Name | Type | Value | Notes |
|---|---|---|---|
| `invoice.nickcollins.co` | CNAME | `669d4715b2e1b5d3.vercel-dns-017.com` | Vercel. TTL 600. Stays. |
| `lab.nickcollins.co` | CNAME | `78c1185325737165.vercel-dns-017.com` | Vercel, the workbench. Stays. |
| `nickcollins.co` | TXT | `ahrefs-site-verification_a1553f7d…547f` | Ahrefs. Keep. |
| `nickcollins.co` | TXT | `202010210411324mwrvo9e…vsza4` | Unidentified verification token from 2020. Keep. |

## Changes at cutover (Gate D only, with Nick's separate OK)

| Name | Type | Today | Notes |
|---|---|---|---|
| `nickcollins.co` | A | `31.43.160.6`, `31.43.161.6` (Framer), TTL 300 | Not proxied by Cloudflare today (`Server: Framer`). |
| `www.nickcollins.co` | CNAME | `sites.framer.app`, TTL 300 | Canonical host. |

`media.nickcollins.co` doesn't exist yet. It's created when the public R2 bucket is approved.

## Mail notes

- SPF uses the `a` mechanism, which follows the apex A record. The cutover changes that A record, so the cutover plan must state what SPF evaluates before and after, even though the SPF record itself stays the same.
- Other observations about the mail setup are in `MIGRATE_OUT/PRIVATE_NOTES.md`. They're outside the rebuild and need their own OK.

## HTTP behaviour today (to preserve)

| URL | Status | Target |
|---|---|---|
| `https://nickcollins.co/` | 308 | `https://www.nickcollins.co/` |
| `https://www.nickcollins.co/` | 200 | |
| `https://www.nickcollins.co/invoice` | 308 | `https://invoice.nickcollins.co/` |
| `https://www.nickcollins.co/portfolio` | 200 | Orphaned. Becomes a redirect to `/projects`. |
| `https://www.nickcollins.co/404` | 404 | |
| unknown path | 404 | |
| `https://invoice.nickcollins.co/` | 307 | `/invoice` (Vercel) |
| `https://lab.nickcollins.co/` | 200 | (Vercel) |
