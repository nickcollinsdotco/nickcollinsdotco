---
name: design-sweep
description: Weekly design-record sweep. Finds the week's design rounds (2+ concept options, a pick or drop) from the capture log, in-the-moment notes and saved sessions, gives the user one tick-list, and records only the ticked rounds as short entries in each project's design record. Also lists portfolio highlight candidates for the win skill. Use when the weekly sweep runs, or when the user says "design sweep", "what did I design this week", or ticks rows from a sweep list.
---

# Design sweep

Status: trial. Author: Nick Collins.

## Inbox (local, never committed)

`$DESIGN_INBOX`, default `~/design-inbox`:

- `log.jsonl`: written by the capture hook (`capture.py`) on every Write, Edit, Artifact publish and Paper/Figma MCP edit in a repo owned by one of `$DESIGN_OWNERS` (comma list of GitHub owners, e.g. `your-name/`; unset logs no repos), or in a folder listed in `watch.txt`. `$DESIGN_SKIP_REPOS` leaves out tooling repos.
- `html/`: every version of every HTML file written there, so options survive after the prototype is gone.
- `notes.jsonl`: picks noted in the moment (`{"date","project","question","options","pick","reason","files"}`), written by a rule in your agent instructions (example below). Best evidence: the reason is the user's own.
- `watch.txt`: extra folders outside any repo, one per line.

### Install the hook

Add to `~/.claude/settings.json` (keep what's there; back it up first):

```json
{ "hooks": { "PostToolUse": [ {
  "matcher": "Write|Edit|MultiEdit|Artifact|mcp__.*[Pp]aper.*|mcp__.*[Ff]igma.*",
  "hooks": [ { "type": "command", "command": "python3 -I <this skill>/capture.py", "timeout": 5 } ]
} ] } }
```

On Windows use `python` and a full path. Check it runs: a Write in a watched repo adds a line to `log.jsonl`.

### The in-the-moment rule

Add to your global agent instructions (AGENTS.md / CLAUDE.md):

```md
When I pick or drop between 2+ design options (layouts, flows, models; not
styling): if I gave no reason, ask "why this one?" in one line, then append one
JSON line to ~/design-inbox/notes.jsonl:
{"date", "project", "question", "options", "pick", "reason", "files"}.
```

## 1. Build the list

1. Read the week's `log.jsonl` lines, `notes.jsonl`, and the matching sessions (`~/.claude/projects/*/<session>.jsonl`) where needed. No `log.jsonl` lines this week → put "⚠ Capture hook not running" at the top of the list.
2. A **round** needs all three:
   - 2+ options that differ in concept (layout, flow, model), not in styling.
   - The user saw them (a picker, a published link, screenshots, options in a reply).
   - A pick, or an explicit drop of all of them. Neither yet and still active → `Open (in progress)`.
   One option built further and iterated on counts as "pick inferred, confirm". Versions of one design (V6 → V7) are updates to the thread's entry, not rounds. Skip tweaks, polish, bug fixes, copy edits, tooling.
3. Check the project's record (`docs/design-record/INDEX.md` in its repo). Same question as an entry → next round of that thread.
4. Follow up every `Open` entry: list what moved since its last date.
5. Write `LIST.md` in the inbox and show it in full:

```
Design sweep, week of <date>: <n> possible rounds
1. [ ] <Project · Area>: <question> | options: A, B, C | pick: B (<evidence>) | new or round 2 of <entry>
Updates to existing entries:
a. [ ] <entry>: Open → new option D (<source>) | pick: B (<evidence>)
Highlight candidates (portfolio):
h1. [ ] <project>: <moment> | <kind> | <evidence>
Follow-ups due: <project>: 30-day metrics for <shipped moment>
Reply with the numbers to record, e.g. "1, 3, a, h1".
```

Highlight candidates come from the `win` skill's `inbox.jsonl`, plus merged PRs and new major versions this week. Done when LIST.md exists and the user has seen it. Write nothing to any repo before they tick.

## 2. Record the ticked rows

Per project repo, on a new branch, one entry per ticked round in `docs/design-record/<yyyy-mm-dd>-<slug>.md`:

```md
# <question>
<first date> → <last date> · Status: Open | Picked | Dropped | Built | Live
**Problem:** one or two lines.
**Explored:** each option, one line and one image (`images/<slug>-<option>.png`).
**Picked and why:** the pick and the user's reason, in their words.
```

- Images: open each option's HTML copy from `html/` with Playwright at 1440 wide (390 for phone rounds). Mock data only.
- Unknown pick or reason: ask one line; never guess.
- Add the entry to `docs/design-record/INDEX.md`. One commit, one PR per repo; merge only on the user's go.
- Ticked `h` rows: add them to the portfolio per the `win` skill.

## Rules

- The inbox holds raw prompts and prototypes: read it, never copy it into a repo as-is. Check for client names, emails and keys before committing anything derived from it.
- End LIST.md with "Trial notes": what was noisy or missing, one line each.
