# Phase 3 bake-off brief

Status: for Nick’s approval. Start after Gate A and approval of the Orbital v0 and this brief. Nick picks the direction at Gate C.

## Purpose

Make the portfolio an instrument for understanding design decisions. A hiring manager should quickly find what Nick did, why it mattered and where to see the evidence. Freelance clients come second. Design-engineering peers can follow the detail into Labs.

Keep Open Sauce Sans, Geist Mono, neutral surfaces, Yeller blue `#0011FF` in light and yellow `#FFEE00` in dark, and frozen URLs and slugs. Keep the ◔ ◡ ◔ mark, first-person voice and existing photo strip. Bring a personal cue into the opening itself, such as Nick’s portrait or a photo from the strip. Let both themes carry an intentional hierarchy.

Avoid generic bento grids, gradient blobs, scroll-jacking, custom cursors, loading intros and full-page canvases. Use mono labels and bracket links where they help people read or act.

## Directions and seats

Each direction uses the same content, assets, interaction and rubric. The examples describe reading order and relationships. Choose the exact layout and controls within those constraints.

| Seat | Thesis and reading order | Must prove | Avoid | How it could fail |
| --- | --- | --- | --- | --- |
| 1 · Instrument panel | The portfolio works as a readable panel of related signals. Scan Nick’s remit and a route to evidence together. In Orbital, read the market control, inherited result and evidence as a group. The lab card puts its question and tunings within one glance. | A short scan reveals the contribution and the relationship between input and output. On phone, the group becomes a useful sequence. | Decorative gauges, data invented to fill panels, equal-weight boxes. | A reader can see everything at once yet cannot tell where to begin. |
| 2 · Editorial feature | The portfolio reads as an authored feature. Follow a first-person opening into a project. Orbital’s choice leads into a short argument with the interaction as an annotated figure. A lab card begins with its question and reads like a short introduction to the study. | A reader can skim the argument through headings and captions, then follow it in order without losing the thread. | Long cover openings, ornamental type and essential facts buried in prose. | The work is inviting to read but Nick’s contribution or the point of the interaction arrives too late. |
| 3 · Terminal index | The portfolio is a text-first index with direct paths to detail. Start with Nick’s identity and a short list of named destinations. Orbital reads as a decision record with an inline input-to-result trace. A lab card reads as an index entry with two named choices. | A reader can jump straight to evidence, then drill down in a predictable order with ordinary links and controls. | Command entry, hidden shortcuts, decorative output and jargon in link labels. | The index is quick to traverse, but the terse labels leave a new reader unable to explain the choice. |

Seat numbers identify directions only. With Opus 5.5 and GPT-6.3 Astra, use seats 1 and 2 to compare scanning a panel with reading a continuous argument. Seat 3 is open. If Nick adds Fable, run all three directions. The orchestrator randomly assigns the active seats to the confirmed models before the clock starts. Every model has an equal chance at each active direction. Use high effort on the approved project accounts in D21 and share any clarification with all contestants at the same time. [D21](DECISIONS.md#d21--project-accounts-and-models-nick)

## Build this slice

| Route | Include |
| --- | --- |
| `/` | The opening from masthead through the first fold at 390 × 844 and 1440 × 900 CSS px, light and dark. Show Nick’s name, “Design engineer”, “Design systems and rule-driven product UX”, the availability from `apps/site/src/content/site.json`, and a clear way to reach Orbital. Keep the existing theme control available. |
| `/projects/orbital` | The first decision in the Decisions section, with a visible choice, a short skim path, access to the full argument and evidence, and one working inheritance interaction. Make Nick’s role and contribution easy to find using the approved copy. |
| `/labs` | One index-card design, rendered for both fixtures below. Each card covers the title, question, poster and two named tunings. Serve local posters first and use plain outbound links for this slice. Keep the card useful without JavaScript. |

About is a reference for voice and photography. Leave the other decisions, below-fold home sections, the rest of the templates and routes, lab detail pages, Workbench, Studio, sharing, hosting and the public colophon outside the slice. The Phase 4 rollout, including site-wide signature behaviours and component ports, follows Gate C. Review entries in a local gallery or directly from their builds. `/bakeoff` stays out of the production tree.

### The existing hero

The built opening already uses an ASCII lens from Nick’s supplied kit over a dark Orbital rule builder. The rule builder is dark in both themes. This is the starting point for the bake-off. The build-time hex hero in the plan predates it. Seats 1 and 3 should retain an instrument or terminal voice through structure and labels. A hex effect is optional for every seat.

**Proposed policy for every seat:** keep, restyle or replace the hero. Keeping or restyling it means the original shader and credit stay intact. Layout, scrim, crop and documented tuning are open. Keep the site-only licence, the local CSS fallback, delayed drawing, the reduced-motion still, off-screen pause and query-only DialKit. The home-only budget exception covers the existing deferred `bg-fx.js` and its paired fallback image preloads under the existing checks. A replacement gets the ordinary 30 KB home limit, with all new JavaScript counted. Remove the kit requests from the opening if you replace it. The kit stays part of this site, with separate redistribution, templates and lab downloads excluded. [FX.md](FX.md) · [Tuning and licence](../../apps/site/public/fx/README.md)

### Shared assets

Paths below are relative to the repository root. Use the same approved Orbital figures in all entries. The opening can draw from the portrait, mark and photo strip.

- Home portrait `apps/site/src/assets/home/portrait.webp` and mark `apps/site/public/favicon.svg`.
- About portrait `apps/site/src/assets/about/portrait.webp`. The photo strip uses `apps/site/src/assets/home/hike.webp`, `cats.webp`, `backgammon.webp` and `bike.webp` from that same `home` directory.
- Rule-builder source `apps/site/src/content/projects/orbital/image-2.webp`. The existing kit uses `apps/site/public/fx/bg-fx.js`, `apps/site/public/fx/bg-2560.webp` and `apps/site/public/fx/bg-portrait.webp`.
- Orbital lead `apps/site/src/content/projects/orbital/thumbnail/src.webp` and decision figures `apps/site/src/content/projects/orbital/image-6.webp` and `apps/site/src/content/projects/orbital/image-7.webp`.
- Shared neutral lab poster `apps/site/src/content/labs/fixture-lab/poster/src.png`. The poster is a fixture placeholder. Use it for both cards and give it empty alt text. The question and summary describe each lab.

## Fixtures

### Orbital

Use the first approved decision from [Orbital v0](../../apps/site/src/content/projects/orbital/index.mdx). The MDX below gives the copy and figures. You can change their presentation and where the interaction sits. The rule-builder image is home artwork. Use the two figures here as evidence for inheritance.

```mdx
<Decision title="Markets are configuration, not copies" choice="Markets share configurable defaults, and their differences live in configuration instead of separate setups.">
  <SkimDeep summary="Read how market configuration works">
    #### Context

    Every market brings its own licensing, compliance, currency, formatting and language rules. The old stack handled those differences through duplication, so markets diverged and operational risk went up.

    #### Two approaches

    One approach is a separate setup for each brand or market. It keeps every market self-contained, but it relies on the same duplication that pulled the old stack apart. The other is one configurable system, with market defaults that entries inherit.

    #### Choice

    I designed the CMS and market configuration around inheritance. Content models are defined as schemas, with their fields and localisation rules, before any content is created. A market sets its countries, regions, languages and currencies, and inherited fields cascade across entries.

    The tension was power against clarity. The system had to make sense to non-technical users, so content teams could work on their own, inside its rules, without calling an engineer.

    #### Evidence

    <Gallery>
      <Figure src="/src/content/projects/orbital/image-6.webp" alt="Orbital's market configurator with Sweden open, adding a region under Countries and Regions from a dropdown of Swedish regions." caption="A market defines its countries, regions, languages and currencies. Inherited fields cascade across entries to keep localisation and behaviour consistent." />

      <Figure src="/src/content/projects/orbital/image-7.webp" alt="The fields of a CMS schema in Orbital, each row showing its field type and a checkbox for whether it is localised." caption="The CMS field editor. Editors mark individual fields for localisation." />
    </Gallery>
  </SkimDeep>
</Decision>
```

**Interaction.** Show the same example CMS entry under two market configurations. Label the native control **Market**, start at **Market A** and allow switching to **Market B** and back. Keep the entry fixed. Update the market default and inherited field together in visible text. Show the explanation alongside the control and make the update available to assistive technology without moving focus.

| Selection | Market default language | Same CMS entry |
| --- | --- | --- |
| Market A | Language A | Inherits Language A from Market A |
| Market B | Language B | Inherits Language B from Market B |

Show **“Illustrative example. The markets and languages are fictional.”** in the interaction and its fallback. With JavaScript off, make both rows and the explanation available as static HTML. The example demonstrates inheritance. Leave rule precedence, overrides and any new product claims outside it.

### Labs

Copy these frontmatters into `apps/site/src/content/labs/<slug>/index.mdx`. The directory supplies the slug. `entry.target` opens the component. Append each preset’s `query` to that target for its link. The tunings use values from the committed Workbench controls. The index card previews the study with a still and links. Workbench supplies the live behaviour. [Tactile stack](../../workbench/src/experiments/card-stack/meta.ts) · [Budget pulse](../../workbench/src/experiments/budget-pulse/meta.ts)

`tactile-stack/index.mdx`

```yaml
---
title: Tactile stack
kind: component
visibility: public
question: How does the same card stack feel with and without spring bounce?
presets:
  - id: no-bounce
    label: No bounce
    query: '?v=%7B%22bounce%22%3A0%7D'
  - id: default-bounce
    label: Default bounce
    query: '?v=%7B%22bounce%22%3A0.22%7D'
entry:
  type: url
  target: https://lab.nickcollins.co/#/component/card-stack
tags: [spring, layout, cards]
date: '2026-11-02'
summary: Open the same card stack with two spring tunings and try picking a card.
poster:
  src: /src/content/labs/fixture-lab/poster/src.png
  alt: ''
---
```

`budget-pulse/index.mdx`

```yaml
---
title: Budget pulse
kind: component
visibility: public
question: How do square and rounded corners frame the same budget meter?
presets:
  - id: square
    label: Square
    query: '?v=%7B%22radius%22%3A0%7D'
  - id: rounded
    label: Rounded
    query: '?v=%7B%22radius%22%3A20%7D'
entry:
  type: url
  target: https://lab.nickcollins.co/#/component/budget-pulse
tags: [data, dashboard, meter]
date: '2026-11-02'
summary: Compare two corner settings on the same segmented budget meter.
poster:
  src: /src/content/labs/fixture-lab/poster/src.png
  alt: ''
---
```

## Build rules and submissions

- Shared base SHA **`<BAKEOFF_BASE_SHA>`**. The orchestrator pins one integration commit after approval and prepares a separate worktree and named branch per contestant. Each contestant starts with dependencies and Chromium installed and gets **90 minutes** for design, implementation, checks and handoff. Submit the work as a draft PR into `rebuild/integration`. No merge or deploy during the bake-off.
- Keep the existing schema fields and shapes. Document any added MDX block with its props and a usage example. Extend semantic tokens within the existing system. Keep their names, theme mechanism and accent pair. Use strict TypeScript with no `any`. [TOKENS.md](TOKENS.md) · [CASE_STUDY_TEMPLATE.md](CASE_STUDY_TEMPLATE.md)
- Cold-visit JS limits are **30 KB standard, including `/labs` for this slice, and 50 KB for the Orbital case study**, in decimal KB measured with the repo’s Brotli checker. The checker reports but does not cap Labs, so apply the 30,000 B cap to its reported total. Orbital gets at most one island. Keep scripts same-origin and add no third-party scripts. The existing kit exception is home-only. Run the existing mobile Lighthouse profile and meet median LCP ≤ 1,500 ms and CLS < 0.05 over three runs. [CI.md](CI.md) · [FX.md](FX.md)
- Keep keyboard focus visible, DOM order usable and touch targets operable. Respect reduced motion and provide a readable static path. Run the built-site checks and require zero axe violations. Keep the repo and all artifacts public-safe. Use only approved material from the shared base. Keep private content, colleague names, new product metrics, raw exports, and any description, URL or image for Task Arena out of code, Git history and review artifacts. Stage by path and run the stealth guard before pushing. [E2E.md](E2E.md) · [PLAN.md](PLAN.md#privacy-hard-rule)

Deliver the branch and head SHA, local build instructions and the decision anchor. Supply screenshots without author or model labels using the following list.

- Home first fold, Orbital decision in Market A, and the Labs index with the first card in view. Capture each at 390 × 844 and 1440 × 900, light and dark. Leave both lab entries reachable in the live build.
- Orbital in Market B at 390 light and 1440 dark with visible keyboard focus. Keep the updated result in frame.
- A rationale of **at most 200 words** covering reading order, how the three surfaces relate, the hero choice, and one trade-off. Report Brotli bytes per slice route and any exempt hero bytes separately, the three LCP and CLS samples and medians per route, check/build/test/E2E results, and what you observed for keyboard, touch, reduced motion and JavaScript off. Put review artifacts outside the production tree.

## Judging

The orchestrator uses the same browser and device settings to reproduce each submission from its pinned head. Give each entry a randomly ordered code. Hand the judge coded screenshots, local previews, rationale and reports with author, branch, model and provider details removed. Keep the code-to-model key until the verdict is written. The orchestrator prepares the evidence and does not score. GPT-6.2 Sol, the brief’s author and a non-contestant, judges.

1. **Pass/fail first.** Verify the shared base, scope, assets and copy, privacy and licence, JS and Lighthouse limits, and the build, link and axe checks. Review both widths and themes for legibility and overflow. Check focus, touch, reduced motion and static reading with JavaScript off. Fixes belong inside the common time box. Report failures with evidence and rank only passing entries.
2. **Keyboard test.** On `/projects/orbital`, use the skip link and Tab to reach the first decision. Open its detail if needed with Enter or Space. Reach **Market** with visible focus. Use the native keyboard controls to change A → B → A. Confirm the market default and the same entry’s inherited field change in text, the update is available without a focus jump, and Tab and Shift+Tab leave the control in order. With JavaScript off, read both states and the illustrative label.
3. **Rubric.** Score each row from 1 to 5. A 1 means the intended reading task takes substantial effort, 3 means it works with some friction, and 5 means it is immediate and consistent. Give one observation per row. Use the rubric to explain the entry’s merits to Nick.

| Criterion | What the judge should be able to do |
| --- | --- |
| Reader priority | In a 60-second skim from home into Orbital, name what Nick did and find the decision and its evidence. |
| Decision and evidence | Explain why configurable defaults were chosen and what the example shows, then connect it to the real figures. |
| Visual and interaction craft | Read the hierarchy in both themes and at both widths, use the interaction comfortably, and recognise a personal voice. |
| Coherence across the slice | Recognise the same design logic on all three surfaces and find a usable path from a lab question to its tunings. |

Write a separate distinctiveness argument for each passing entry. Cite the reading order, the way detail is reached and how the interaction fits. Identify which part of the arrangement could carry through the rest of the site. Keep this argument outside the numeric rubric. When totals tie, give Nick the tied entries with the decisive trade-off for each. Nick makes the final pick and names what carries forward at Gate C. If all entries fail, report the failures and bring the next decision back to Nick.

## Questions for Nick

1. **Allow keep, restyle or replace for every seat?** Yes / No. Recommend **Yes**, so the shared kit remains available while each direction can choose its own opening. No means all seats retain the kit and can rearrange the opening around it.
2. **Add Fable as the third contestant?** Yes / No. Recommend **No**, to run the two structurally furthest apart and leave the third seat open.
3. **Approve this brief, including the 90-minute time box?** Yes / No. Recommend **Yes**. The three-surface slice fits a single time box with installation done in advance.
