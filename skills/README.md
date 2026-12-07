# Skills

Agent skills I use and maintain. Each folder holds a `SKILL.md` for Claude Code, Codex, Cursor and other agents that read the format.

Install one:

```sh
npx skills@latest add nickcollinsdotco/nickcollinsdotco --skill <name>
```

Or copy its folder into `~/.claude/skills/`.

| Skill | What it does |
| --- | --- |
| [`win`](win/SKILL.md) | Private portfolio record. Logs a work highlight (shipped feature, handoff, new version, praise, metric, new system) to the private portfolio repo, captures before/after screenshots, and drafts CV bullets, LinkedIn posts or case studies from it. |
| [`preview`](preview/SKILL.md) | Publish a standalone HTML prototype to a public Vercel link to send to someone, after leak checks, and record it in a private index. Also revokes, renews, deletes and lists those links. |
| [`design-sweep`](design-sweep/SKILL.md) | Weekly design-record sweep. Finds the week's design rounds (2+ concept options, a pick or drop) from the capture log, in-the-moment notes and saved sessions, gives the user one tick-list, and records only the ticked rounds as short entries in each project's design record. Also lists portfolio highlight candidates for the win skill. |

## Also worth a look

- [alexcollins/skills](https://github.com/alexcollins/skills): my brother's set. A grill → spec → build → review flow, plus `design-contract` (DESIGN.md and tokens gated by the build), `polish` and `motion`. I use his `agent-conventions`, `design-contract` and `diff-review`.

MIT licensed: see [LICENSE](LICENSE). Published from my private skills repo; changes made here get overwritten. Issues and suggestions welcome.
