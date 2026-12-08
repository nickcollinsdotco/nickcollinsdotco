# Framer migration export

Run from the checkout with Node 24, Git, npm and an authenticated Framer CLI.

```sh
node scripts/migrate/export/run.mjs
node scripts/migrate/export/verify.mjs
```

The runner opens a read-only session for the portfolio project. Pass `--session <id>` to reuse an open session. It invokes `npx --yes @framer/agent@latest` from the private output directory. Once the canvas and CMS reads finish, it requests sitemap and project HTML sequentially at most once per second. Draft routes are excluded. Asset inventory uses references only.

## Private output

Set `MIGRATE_OUT` to an existing private directory, or use the default sibling of the main checkout named `nickcollinsdotco-migrate-out`. The exporter checks the registered Git worktrees and writes under `MIGRATE_OUT/export/`. Raw content, private names, generated reports and hashes of the exported files belong outside this public repository.

| Path under export                      | Contents                                                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| collections/                           | Full Projects and Playground schemas and rows in Framer order, plus inventory counts for other collections |
| pages/, pages/drafts/                  | Canvas text, instances, controls and media URLs per page                                                   |
| side-projects.json                     | Home table controls and ordered rows                                                                       |
| redirects.json, styles.json, site.json | Redirect settings, styles and referenced fonts, project, publication and custom code                       |
| live/                                  | Sitemap statuses and HTML metadata                                                                         |
| manifest.json                          | Item visibility proposals, zero-based side project indices, asset references and route inventory           |
| SUMMARY.md                             | Counts, anomalies and API limitations                                                                      |
| run.json                               | Execution time, durations, CLI version and session                                                         |

The manifest counts rows in collections and lists, text nodes plus instances in each page file, top-level sections in settings objects and one document each for the manifest, summary and run record. Semantic array ordering follows Framer. Hash each file before and after a rerun to compare unchanged source snapshots, excluding run.json. Verification checks the expected inventory against the private output and exits nonzero on mismatch.
