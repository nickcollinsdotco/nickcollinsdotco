---
name: win
description: Private portfolio record. Logs a work highlight (shipped feature, handoff, new version, praise, metric, new system) to the private portfolio repo, captures before/after screenshots, and drafts CV bullets, LinkedIn posts or case studies from it. Use when the user says "/win", "log this win", "portfolio moment", "add to my portfolio", "before shot", "CV bullet", "case study for X", or asks what they have achieved on a project.
---

# Win (portfolio record)

Status: in use. Author: Nick Collins.

Repo: `$PORTFOLIO_DIR`, default `~/DEV/portfolio`: your **private** portfolio repo. Missing → ask for its URL and clone it there. Read its README for the inbox line format and layout; if it has none, use the layout below.

```
inbox.jsonl              one line per moment, newest last
projects/<slug>/moments.md, CASE.md, media/{before,process,after}/
projects/_template/      copied for a new project
outputs/                 redacted public drafts
```

Inbox line:

```json
{"date": "2026-12-07", "project": "<slug>", "kind": "handoff", "moment": "what happened, one line", "why": "why it matters", "evidence": ["<PR, link>"], "media": ["projects/<slug>/media/process/<file>.png"], "source": "session"}
```

`kind`: `shipped`, `handoff`, `version`, `decision`, `praise`, `metric`, `system`, `milestone`, `before`. `source`: `session` (logged by an agent), `manual` (`/win`), `sweep`.

## Log a moment (`/win <text>`, or silently when a rule says so)

1. Append one JSON line to `inbox.jsonl` (format in the README). Use the project slug from `projects/`. If there's no folder yet, use a new kebab slug; the sweep creates the folder.
2. Evidence: links (PR, Figma node, preview link, chat permalink) and paths. A pasted screenshot → save it to `projects/<slug>/media/process/<date>-<short>.png` and list it in `media`.
3. Praise: quote it exactly, with name, role and where. Don't paraphrase.
4. Commit only `inbox.jsonl` and the new media, then push. Private repo, so no PR is needed.
5. `/win`: reply in one line. Silent: say nothing unless asked.

## Before shots

When work starts on a screen that exists in a live or staging product, take "before" screenshots before anything changes. Use Playwright at 1440 wide, and 390 for phones. Mock data only: a screen showing real customer or client data is not saved. Save them to `media/before/<date>-<screen>.png` and log a `before` line. Older work: rebuild "before" from git history (`git show <old commit>:<file>` → render), Figma version history, or earlier design-record images.

## Outcome follow-ups

When a moment is `shipped`, add `"follow_up": ["<date+30>", "<date+90>"]`. The weekly sweep lists due follow-ups: pull metrics and reactions from wherever the project keeps them, then log a `metric` line.

## Write outputs (only when asked)

- **Case study / CASE.md:** fill from moments, design-record entries, media and git/PR history. Mark unknowns `?` in "Gaps" and ask. Never invent metrics or quotes.
- **CV bullet:** action verb, scope, result with a number. One line.
- **LinkedIn post / public case study:** a redacted copy in `outputs/` with no confidential numbers, roadmap, unreleased features, colleagues' words without consent, or real data. Run `emil-unslop-writing`. Publish anywhere public only on an explicit go.

## Rules

- Private repo: client-confidential material can live here, but none of it leaves without redaction, the user's go, and the engagement's terms allowing it.
- Never copy secrets, tokens, emails or real customer data.
