# Private media inventory

Run these commands from the worktree root with Node 24, Git and npm. The Framer export must already exist.

```sh
npm ci --prefix scripts/migrate/assets
node scripts/migrate/assets/fetch.mjs
node scripts/migrate/assets/report.mjs
node scripts/migrate/assets/contact-sheet.mjs
node scripts/migrate/assets/verify.mjs
```

The exporter’s output resolver reads `MIGRATE_OUT` or the private sibling directory `nickcollinsdotco-migrate-out` next to the main checkout. All generated files belong there.

| Private path                            | Contents                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------ |
| `assets/blobs/`                         | Image and document responses named by SHA-256 and detected format              |
| `assets/index.json`                     | URL-sorted successful records and errors. Blob paths are relative to `assets/` |
| `assets/run.json`                       | Run timing, body downloads and cached records                                  |
| `assets/REPORT.md`                      | URL totals, deduplicated public CMS originals, overlap and review exceptions   |
| `contact-sheet/index.html`              | Offline playground review in exported collection order                         |
| `contact-sheet/thumbs/`                 | First-frame WebP previews and placeholders for items without an image          |
| `contact-sheet/keep-list.template.json` | Default decisions in collection order                                          |

Fetch uses each manifest URL verbatim, including existing queries. Video and font records use response headers. If size is unavailable or HEAD is unsupported, the fetcher requests one byte and cancels the body. A cached blob is read and hashed before reuse. Rerunning fetch retries errors. Inspect the response type and detected format for shared document links.

Open the HTML directly in a browser. Keep and note edits are stored locally when browser storage is available. Download the keep list to save all decisions to a file, including entries outside the current filter. Video-only entries show a placeholder and the size from the server when available.
