---
name: preview
description: Publish a standalone HTML prototype to a public Vercel link to send to someone, after leak checks, and record it in a private index. Also revokes, renews, deletes and lists those links. Use when the user says preview, ship a preview, share link, send this to someone, or revoke/renew a preview.
---

# Preview

Status: in use. Author: Nick Collins.

Every public link is **permanent in the wild**: revoking stops the next open, never the copies already sent, unfurled or screenshotted. The checks exist for that reason. When one fails, report it and stop. Fix the content only when the user asks.

All commands run `node <this skill>/preview.mjs <command>`. The script holds the rules (deny lists, allowed hosts, expiry); read it, don't restate it.

## Publish

1. **Pick the entry file.** One standalone `.html` page. Pages that need a dev server aren't supported. Done when you have its path and a short title, and know who it's going to, if the user said.
2. **Opt in.** The nearest `brief.md`, `prd.md` or `PREVIEW.md` above the file must contain both lines below. Add them only when the user confirms the page holds fake data only.
   ```
   Public-preview: yes
   Public-preview-data: synthetic
   ```
   By default the published page's title becomes "Prototype" and its share tags (`og:`, `twitter:`) and icons are removed, so a link unfurls without saying what it is. For a page meant to be shared under its own name (a landing page), add `Public-preview-meta: keep`, only when the user asks.
3. **Dry run:** `publish <entry.html> --title "…" [--to "who"] [--tags a,b] [--summary "…"]`. Without `--yes`, it stages, runs every check and publishes nothing. Exit 1 means a check failed: report each FAIL line and stop. Exit 2 means it passed. A `deny.json` hit (a staff or client name, a production repo) fails the check: offer a share copy (below).
4. **Confirm.** Show the user the file list (source → public path) and the WARN lines, and ask with AskUserQuestion whether to publish. The checks can't judge whether a business detail is confidential; the user's confirmation covers that.
5. **Publish:** rerun the same command with `--yes`. It creates or reuses the `nc-p-xxxxx` project, deploys, checks that the page is open and the version URL is locked, writes `<registry>/registry.json` and redeploys the index. If a post-deploy check fails, it locks the project itself and exits 1.
6. **Report** the public link (the one to send) and the version link (only the owner can open it). Add a dated line `Published copy: <public link>` to the brief.

Links stay public until revoked. Pass `--days N` only when the user asks for an end date. Republishing the same title (or `--slug`) updates the same link.

## Share copies

When the page names a real person, cites production code, or shows a real screenshot, publish a redacted copy instead, after the user agrees. Write `<page>.redact.json` next to the page:

```json
{ "output": "prototype-v2-share.html", "why": "client name removed",
  "rules": [ { "find": "Acme today", "with": "Current design", "count": 1 },
             { "find": "\\bAcme\\b", "with": "the current design", "regex": true, "optional": true } ] }
```

- `publish <page>` (or `publish <output>`) regenerates the output from the page on every run, then stages and checks it. Never edit the output by hand.
- Each rule must match `count` times, or at least once without `count`; `optional: true` allows none.
- `share <page>` regenerates the output without publishing. Commit the rules file with the page.

## Other commands

| Command | Does |
| --- | --- |
| `revoke <slug or any URL>` | Locks the project (All Deployments); confirms the page stopped opening |
| `renew <slug> [--days N]` | Reopens a revoked link; sets an end date with `--days`, otherwise clears it |
| `delete <slug> --yes` | Removes the project for good. Ask before passing `--yes` |
| `status` | Lists every preview; flags expired links, links older than 90 days, and strays |
| `status --sweep` | Revokes links past their end date. Only when the user asks |
| `share <page>` | Regenerates the share copy from its `.redact.json` |
| `index` | Redeploys the private index |

## Setup (once per machine)

- **Vercel:** `npm i -g vercel`, `vercel login`. Set `PREVIEW_VERCEL_TEAM` to your team slug. Use Standard Protection as the team default, so only a project's production domain is open.
- **Registry:** a private git repo cloned at `PREVIEW_OPS_DIR` (default `~/DEV/previews`), holding `registry.json` (start with `[]`) and `index.html` (copy `index.template.html` from this folder). Optional `deny.json` there for names and hosts per client (format in the script's header comment).
- **Secret scan:** needs `gitleaks`.
- `PREVIEW_REPOS_DIR` (`NC_REPOS_DIR`) is where source repos are checked out, for revoke notes; default `~/DEV`.
