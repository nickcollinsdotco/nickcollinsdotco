# Case studies

Decided in the grill session on 2026-12-08. Terms follow `/CONTEXT.md`.

## Rules for v0 (until interviews happen)
- **Sources:** existing Framer copy, image captions, the hidden "Orbital Copy" and "Orbital Long" drafts, and, for Skiller Whale only, the live skillerwhale.com.
- **Format:** decision log (context → options considered → choice → evidence), with a Skim/Deep toggle. Write with `my-writing-style`, then run `unslop`.
- **Inference allowed:** restructuring copy, inferring the decision behind an image from its caption, and framing plausible "options considered" ("we weighed X against Y").
- **Never:** invented metrics, outcomes, quotes or colleague names. Use stats only if they already exist in Framer, for example "Orbital Long".
- **Credits:** roles only on public pages ("with 6 engineers, a PM and the CTO"). Names can go on shared pages.
- **Confidentiality:** Armstrong Operations, Skilling and Skiller Whale are fully public: names, screens and metrics.
- **Process:** every page is marked `draft: "v0"`. Nick skim-approves each one before it publishes. **Orbital goes first**, because its approval unblocks the bake-off.
- **Known fixes:** the typo "Backlend" → "Backend". The Rule Engine's challenge, objectives, approach and results text is copied word for word from Orbital, so rewrite it. Remove the "xxx" placeholders and the leftover "Travel Easy" template text.

## The set

| Case study | Role | URL | Framer sources | Client · dates | v0 notes |
|---|---|---|---|---|---|
| **Orbital** | overview | `/projects/orbital` | `orbital` (+ hidden `Orbital Long`, `Orbital Copy`) | Armstrong Operations · Q4 2023–Q1 2026 | Short: the platform, Nick's role as embedded design owner, outcomes. Links to the two deep dives. Resolve the date conflict ("2021–2026" on the index) to Q4 2023–Q1 2026 unless Nick says otherwise. |
| **Orbital Rule Engine** | deep dive | `/projects/orbital-rule-engine` | `orbital-rule-engine` (galleries 9/11/3/8/9 with captions) | Armstrong Operations · Q4 2023–Q1 2025 | The rule-precedence decision. Home of the interactive Orbital demo. Must not repeat the overview's text. |
| **Orbital Design System** | deep dive | `/projects/orbital-design-system` | `orbital-design-system` (8 images) | Armstrong Operations · Q4 2023–Q3 2025 | Token architecture: semantic/primitive/mode, pipelines, governance. Nick was Design System Lead. Its case fields are empty in Framer, so infer from the long description and images. |
| **Skilling** | standalone | `/projects/skilling` (new) | `skilling-onboarding-2.0` (main story) + `skilling-trader` (7 images, visuals) | Skilling · Q4 2021–Q4 2022 | Framed on Onboarding 2.0: Nick was Product Design Lead on a regulated trading product, covering research, prototyping and testing with 3 engineers, a PM, the Marketing Manager and the CTO. Trader images serve as supporting visuals. |
| **Skiller Whale** | standalone | `/projects/skiller-whale` | `skiller-whale` (1 thumbnail, 1 sentence) + live skillerwhale.com | Skiller Whale · dates unknown | Heavily inferred: a site redesign to clarify the live-coaching proposition and support conversion. Flag every inferred claim in the approval note to Nick. |

## Redirects
- `/projects/skilling-onboarding-2.0` → `/projects/skilling`
- `/projects/skilling-trader` → `/projects/skilling`
- `/projects/skilling-design-system`, `/projects/skilling-rebrand` → `/projects/skilling` if Nick drops them at Gate A. They look like template leftovers: the team names are fake and the Rebrand's description is about a component library.

## Everything else
Every other project becomes a **card**, and its images go into the **Playground** tagged by project. There are no visual-piece pages. The orchestrator proposes the split in INVENTORY.md, and Nick approves it at Gate A.

## Later: interviews (not soon)
Interviews replace v0 one case study at a time, by live chat for Orbital and voice memos for the rest. Each v0 page lists the "open questions for interview" its draft couldn't answer, such as real metrics, the options Nick actually considered, and dates.
