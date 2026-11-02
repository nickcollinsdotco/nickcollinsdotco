# From component shelf to interaction lab

## Direction

Confirmed preferences: a **/lab section of the existing site**, prioritizing a **polished gallery with editable demos**, matching the current site's **switchable light/dark styling with blue/yellow accents**. The hosting direction subsequently changed to **lab.nickcollins.co**, matching the existing invoice app: Vercel hosting with a Cloudflare CNAME. The app serves at the subdomain root and preserves `/lab/` for existing links. See DEPLOYMENT.md for connection status.

Build a personal collection with enough structure that it can become a tool later. A component should retain its implementation, controls, inspiration, and explanation. A variation should capture a deliberate choice, not just another screenshot.

The current product has two useful places:

- **Library:** the things that run. Live demos, saved variations, source, and a clean presentation stage.
- **Notebook:** the things that might exist. An interaction brief, references, and a status. Exporting a brief is the bridge into a coding session.

The workspace uses the main site's Open Sauce Sans, Geist Mono labels, neutral black/white surfaces, and blue (`#0011FF`) in light mode / yellow (`#FFEE00`) in dark mode. A persistent light/dark switch themes the navigation, stages, editor, and notebook. Individual studies have their own editable palettes.

## Phase 1 — A useful place to keep things (implemented)

Six original experiments; searchable and filterable gallery; favorites; typed controls; preview/replay; narrow stage; background changes; reduced motion; source/usage viewer; saved variations; presentation URLs; local idea notebook; backup/restore; folder-based registration; scaffolder; a static production build.

The foundation is intentionally small: React, TypeScript, Vite, Motion for the spring studies, and scoped CSS. A backend is unnecessary until syncing or generation becomes useful.

## Phase 2 — Recreate, compare, and curate (next)

Start with three focused studies from the saved Yuri cards, each with its reference filename and source post recorded. The current cards are interpretations of the collection, not exact reproductions.

1. **Operating mode / reserve card.** Explore the dial, threshold, and segmented meter seen in `@yurygok (91).jpg`. First reproduce the hierarchy, then create two interaction alternatives: direct drag and stepped selection.
2. **Request rhythm.** Explore the circular request instrument and adjacent timeline in `@yurygok (37).jpg`. Give the chart a readable data alternative and let a user scrub a specific moment.
3. **Model routing panel.** Use the model-picker and filter-panel references to test selection, density, and disclosure. Compare always-visible explanations with expansion only on selection.

Helpful workbench improvements:

- A/B stages with linked controls, so changing one variable makes the difference legible.
- Named variants and notes about _why_ one feels better. Keep provenance when forking a variant.
- Save a capture and a short interaction clip alongside the code.
- A showcase collection: order experiments, choose a default preset, add a short write-up, and hide unfinished entries from the public collection.
- Demo-specific scenario controls: empty, long content, loading, error, and success. Avoid a generic state toggle that doesn’t actually exercise component behavior.
- True iframe-based viewport testing and style isolation. The current narrow stage constrains the component’s container; it does not change browser media-query width.
- Evaluate DialKit for richer spring/timeline tuning if the simple generated controls become limiting.

Do this before adding accounts or a full browser code editor. More good components and thoughtful presets make the collection useful immediately.

## Phase 3 — Agent-assisted exploration

Turn a notebook entry into a structured generation request:

```text
Brief + references + constraints
    → three genuinely different directions
    → choose one to build
    → isolated generated project
    → build, interaction and accessibility checks
    → review in the workbench
    → promote an accepted result into the registry
```

Each run should record the original brief, chosen model/provider, parent experiment, relevant references, timestamps, generated files, checks, and reviewer notes. A rejected direction stays inspectable; it should not overwrite a good component.

Useful constraints: intended task, primary interaction, visual density, tone, motion character, reduced-motion behavior, touch/keyboard requirements, dependency budget, and allowed data/API sources. These produce more distinct ideas than “make it cooler.”

Generation needs a server-side job runner with provider secrets kept off the client, a bounded workspace, dependency controls, and a separate preview origin or sandbox. Generated code should not execute in the notebook’s trusted origin. Existing `meta.ts` contracts and build checks become the promotion gate.

First automation: **“Give me three directions for this saved idea.”** Then let the user select one. Add background batches only when individual runs have reliable previews, failure reporting, and cost limits.

## Phase 4 — A personal interaction lab

- Scheduled explorations from a curated reference queue.
- Compare multiple generated directions simultaneously.
- Keep/fork/reject decisions improve future briefs through explicit preferences.
- Promote selected ideas into polished components with installable source bundles.
- Publish a small curated gallery rather than every generated result.

Potential domains beyond cards: tiny agent consoles, command launchers, audio and timeline controls, tactile toggles, focused text effects, contextual action bars, and playful empty states.

## Boundaries in this first version

- No automated AI generation or arbitrary code pasting/execution.
- No cloud sync, team editing, authentication, or shared writable notebook.
- No automatic screenshot/video capture.
- No pixel-perfect claim for third-party references, and no redistribution of the saved image/video archive.
- Public hosting is ready to configure but has not been performed.

## References that informed the plan

- [React Bits](https://reactbits.dev/get-started/index): the breadth of live, expressive interactions and text effects.
- [Nexvyn UI](https://ui.nexvyn.dev/): considered micro-interactions and focused component presentation. Its component documentation informed the preview/usage/props separation.
- [Yuri Gokoryan](https://x.com/yurygok): local saved cards were the visual reference for compact dark instruments. The X page itself was inaccessible to the fetch tool.
- [DialKit](https://www.dialkit.dev/): shaping interfaces with live controls and keeping useful versions.
- [21st.dev](https://21st.dev/community/components): component discovery, attribution, and agent-oriented reuse.
- [TypeUI](https://www.typeui.sh/ui-foundations/configurator): editable foundations and reference-driven choices.
- [Pin UI Selection List](https://www.pinui.xyz/components/selection-list): reference supplied through the URL attachment; its page content was inaccessible to the fetch tool.
- The supplied Emil Kowalski interaction-lab and Benji Taylor Stageshow videos: sampled frames informed the distinction between experimental interactions and a well-presented showcase. Audio was not transcribed.
