# Case-study template

The project entry supplies the title, summary, lead media, credits, body and links. Empty fields disappear. A public overview links to its public deep dives through their `overview` references. Adjacent public studies follow `order`. Unlisted studies remain reachable by direct link.

## Authoring blocks

Use the editor's existing block fields. The examples below use values from the Orbital round-trip fixture, shortened where the block accepts a list or rich children.

**Rail** puts roles, team, dates and optional outcomes in an `aside` with a definition list. Give a stat a value and a meaningful label. Omit unknowns. It stays in the reading flow, including on wide screens, so a long team or role can never cover the narrative.

```mdx
<Rail role="Embedded design owner" timeline="2023-Q4 to 2026-Q1" stats={[{"value":"3","label":"Fixture gallery images"}]} />
```

**Decision** groups a heading, the one-line choice and rich children in a bordered section. Keep the choice visible and put context, options considered and evidence underneath. The editor accepts Markdown headings for those labels.

```mdx
<Decision title="Fixture decision" choice="Use three gallery images.">
  #### Context

  This section exercises the editor.
</Decision>
```

**SkimDeep** provides a native `details` disclosure. Name its `summary` for the detail it reveals. Enter, Space and touch operate the disclosure. Print exposes its contents.

```mdx
<SkimDeep summary="Read the standalone figure">
  ## Fixture figure

  This figure also appears in the gallery.
</SkimDeep>
```

**Figure** pairs a responsive image with an optional `figcaption`. Describe the visual in the alt field and explain its significance in the caption.

```mdx
<Figure src="/src/content/projects/orbital/field-editor.png" alt="Orbital CMS editor" caption="CMS field editor view." />
```

**Gallery** groups one to twelve figures in source order. Each caption belongs to its own figure. At 700 CSS pixels and above, pairs share a row and a final unpaired figure uses the full row.

```mdx
<Gallery>
  <Figure src="/src/content/projects/orbital/field-editor.png" alt="Orbital CMS editor" caption="CMS field editor view." />
</Gallery>
```

**Video** renders a native player with controls, an optimised local poster and an optional caption. Supply the public video URL and a poster. Playback begins on request.

```mdx
<Video src="https://framerusercontent.com/assets/ZGaahBBbFzJ0UYYyAHSgT2gAVXo.mp4" poster="/src/content/projects/orbital/thumbnail/src.png" caption="Steelhat Studio thumbnail video used as a fixture." />
```

**Compare** pairs two images in a figure. In browsers with slider-thumb anchors, move the native range using touch, a pointer or the arrow keys. Other engines display both images in sequence. Use related views with the same crop and give each meaningful alternative text.

```mdx
<Compare before="/src/content/projects/orbital/entry-list.png" beforeAlt="Orbital CMS entry list" after="/src/content/projects/orbital/field-editor.png" afterAlt="Orbital CMS editor" />
```

**TokenStrip** presents name/value pairs as a definition list with code values. Supply the authored token strings in reading order.

```mdx
<TokenStrip tokens={[{"name":"Fixture token","value":"example"}]} />
```

**Embed** links the lab poster, title and question together. The build looks up the lab slug and rejects unknown or delisted entries. URL and iframe entries link to their destination. Island entries use the lab detail route.

```mdx
<Embed lab="fixture-lab" />
```

The header uses the muted text token for its summary and a 14px mono status label on a 25% ink fill. With the 80px masthead, the badge starts at y=240 on phones, y=440 from 700 to 1024px, and y=320 above that band.

## Outline and images

The page owns the sole `h1`. Begin a body section at `##`. Markdown can descend one rank at a time. At build time each Decision title takes the rank below the surrounding heading and its inner labels take the following rank, capped at HTML's `h6`. A top-level Decision therefore renders `h2` and its fixture's authored `#### Context` renders `h3`. The MDX saved by Keystatic keeps its original heading marks.

Astro emits WebP candidates at 360, 480, 720, 960, 1200 and up to 1600 pixels, bounded by the source width. These cover a phone at two pixel densities, pairs of gallery figures, and the wide desktop lead. The lead reserves its intrinsic ratio and requests high priority immediately. Its `100vw` estimate allows for the full-width shell. Lazy figures use `auto, 100vw` so supporting browsers measure the actual column before picking a candidate. Video leads reserve the poster ratio and request no video data before interaction.

## Framer comparison

The comparison uses private Framer fold and full-page captures and local Chromium screenshots. The light and dark captures share geometry. The case study follows the OS theme through the semantic tokens. The comparison uses the integrated shell with its header, footer and fluid page gutters.

| Page | 390 px, light and dark | 1440 px, light and dark |
| --- | --- | --- |
| Orbital | Status, single-line title, summary and rounded image follow the reference order. The approved CMS entry list replaces the held original thumbnail. The hero starts beneath the mobile navigation and the image keeps its original aspect ratio. | Title and summary share a baseline above the lead. Introductory copy and credits occupy adjacent columns. The theme accent marks the status and the metadata uses the shared mono labels. |
| Orbital Rule Engine | The single-line title and compact summary lead into an uncropped approved rule-builder image. The visible rule view differs from Framer's held thumbnail. | The wide header has the same hierarchy. The title fits on one line beside the summary. The replacement lead and the two-column gallery change the image sequence and page height. The retained body includes the imported challenge and results copy. |
| Orbital Design System | The title breaks over two lines. The approved documentation screen replaces the held thumbnail, changing the prominent image below the summary. | The title uses the 72 px token. It stays on one line next to the summary, as in the reference. Only the five cleared source images appear. |

The migration omits the private team names and unapproved images. The template shows the available category and adds explicit deep-dive, overview and adjacent-study links. Skilling combines two live pages. Skiller Whale has no timeline. The fixture has no Framer equivalent.

## Integration notes

The integrated shell provides an unconstrained main slot, canonical URL, skip link, footer and theme control. The case study applies the shared gutter inside that slot. The page uses the original layout contract. The integrated layout now accepts an image prop, so the shell owner can wire the project thumbnail for individual social cards.

There is no dedicated status token for a shipped case study or breakpoint token. The status dot uses the semantic accent and the layout uses the documented 700 and 1025 px Framer boundaries. Frame geometry and image candidates are independent of type tokens. The disclosure, comparison and gallery add no motion. The existing block props are sufficient for the fixture and current content. For future narrated videos, a captions-track URL and language would allow a native subtitle track.

## Measurements

Three-run mobile Lighthouse medians were 1278.5 ms LCP for Orbital and 1203.2 ms for Rule Engine. Both recorded 0.0000 CLS. The latter used the standard case-study mobile profile with Rule Engine as its representative.

These are unique WebP bytes selected by Chromium at DPR 1 after scrolling through each entire page. The lead and a repeated figure count once when they use the same URL. The byte counts include below-the-fold images.

| Page | 390 px | 1440 px |
| --- | ---: | ---: |
| Orbital | 20,180 | 157,140 |
| Rule Engine | 92,502 | 460,896 |
| Design System | 26,450 | 218,842 |
| Skilling | 69,762 | 680,050 |
| Skiller Whale | 12,620 | 63,222 |
| Editor fixture | 27,920 | 122,962 |
