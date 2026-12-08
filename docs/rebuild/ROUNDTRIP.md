# Phase 1 editor round trip

**Orbital gate: PASS.** Project migration may start from the canonical fixtures. Keystatic read the imported Orbital entry, and its own serialiser produced the same bytes after a tracked checkout. Each edit built with a focused diff and appeared in the static page. Projects, pages, site, experience and stack are editable in local mode.

Run 1 found that Keystatic 0.6.10 requires a `{ discriminant, value }` wrapper for a conditional field. It rejected the flat side-project and lab fixtures on open. Astro 7.4.14 skipped the wrapped side-project row because its ID was nested, and Zod rejected the wrapped lab. Playground media has the same incompatible union. Astro reads those three locked shapes on the scaffold branch. Keystatic exposes the other five collections.

## Evidence

Run `npm ci`, `npx playwright install chromium`, `npm run check`, `npm run build`, `npm test` and `npm run roundtrip` from `apps/site`. The round trip uses a local Astro dev process and committed fixtures, including a neutral upload image. The importer alone reads the private export when run without test options. The tests cover the same importer with synthetic inputs in CI.

| Check | Result | Evidence |
| --- | --- | --- |
| A1. Import and no-op save | Pass | Orbital, Steelhat Studio and Site open. Playwright verifies the bytes from Keystatic's **Copy entry** action, clicks Save and checks an empty Git diff. Keystatic skips a disk write for untouched state. Copy uses the same serialiser as Save. |
| A2. Gallery caption | Pass | One removed line and one added line. Only the first Figure's caption changes. |
| A3. Gallery upload | Pass | One added Figure and its separating blank line, plus one PNG next to the MDX. Built HTML references the optimised WebP. |
| A4. Video poster and lab reference | Pass | Each save changes one attribute on one line. The valid temporary lab appears in the built page. An unknown slug exits nonzero with `Unknown lab "unknown-roundtrip-lab" in Embed`. |
| A5. Gallery reorder | Pass | Select the Figure label and drag it. Git removes and inserts the same Figure line and separator. Rendered captions follow the new order. |
| A6. Build and revert | Pass | The build runs after each edit. Playwright asserts the changed HTML, then restores the original bytes and checks the content tree. |
| A7. Aggregate JSON | Pass | Add two Stack rows, edit a Note and reorder with the keyboard drag control. Keystatic preserves the `items` envelope and field order. Missing and duplicate IDs both exit nonzero in a real build. |
| A8. Line endings | Pass | Windows with `core.autocrlf=true`. `apps/site/.gitattributes` sets `eol=lf` for text. The suite forces tracked checkout of the no-op fixtures, verifies LF on disk and checks the serialised bytes. |

Trimmed MDX diffs. The attribute values shortened with `…` are unchanged in the actual diff.

```diff
-      <Figure src="…/entry-list.png" alt="…" caption="CMS entry list showing …" />
+      <Figure src="…/entry-list.png" alt="…" caption="Gallery caption edited in the fixture." />

+      <Figure src="…/roundtrip-upload.png" alt="Fixture upload" caption="Gallery upload fixture." />

-<Video src="…" poster="…/thumbnail/src.png" caption="…" />
+<Video src="…" poster="…/field-editor.png" caption="…" />

-<Embed lab="fixture-lab" />
+<Embed lab="roundtrip-lab" />
```

Stack after editing and reordering.

```json
{
  "items": [
    {
      "id": "fixture-two",
      "name": "Fixture two",
      "note": "Edited fixture note.",
      "order": 2
    },
    {
      "id": "fixture-one",
      "name": "Fixture one",
      "order": 1
    }
  ]
}
```

The build produces 93,743 bytes across `index.html`, `projects.html`, `projects/orbital.html`, `404.html` and optimised media. Astro checks all collections against Zod. Build tests verify the frozen project slugs, canonical host, unlisted treatment, card anchor, mask-only row and zero JavaScript. Production has no adapter, admin or API route. The assets-only Worker config is committed. D12's explicit `/404` rewrite belongs to the later redirects task.

## Files and images

MDX entries live at `src/content/{projects,labs,pages}/<slug>/index.mdx`. The Astro glob derives the ID from the directory. Keystatic and Astro share the folder with its assets. In an MDX frontmatter image field, Keystatic writes a Vite-root path such as `/src/content/projects/orbital/thumbnail/src.png`. Astro's `image()` validates and resolves it. An MDX component prop contains the same kind of path with its uploaded filename. The renderer resolves those strings through Vite's image imports, then uses Astro Assets to emit WebP. Different references can share one source image. Keep distinct upload filenames for distinct images.

Each aggregate is a singleton file with a top-level `items` array. The checked file loader uses Astro's `file()` loader and propagates parse errors that Astro would otherwise log and swallow. The site singleton stays a flat `site.json`.

Orbital uses the export's WIP status for this fixture. The inventory records a separate status decision for the live migration. Images 1, 6 and 7 are byte-identical to their indexed blobs. I reviewed those three screenshots and found no readable person's name or email address. Image 3 also contains a readable name and email address, so it was excluded alongside Image 4, Image 5 and the original thumbnail. Image 6 is the fixture thumbnail. The committed media totals 346,890 bytes including the two generated neutral posters. No resize was needed. The video is the public Steelhat Studio thumbnail URL from the manifest.

The diff had no matches for three sampled surnames from the export's Team field. Both stealth tree checks reported clean. The added text had no home paths, token patterns or email addresses beyond the public contact address.

## MDX blocks

| Block | Keystatic kind | Saved form | Editing notes |
| --- | --- | --- | --- |
| Rail | `block` | `<Rail role="…" team="…" timeline="…" stats={[{"value":"…","label":"…"}]} />` | Use roles only in Team. Stats are rows in the Edit dialog. |
| Decision | `wrapper` | `<Decision title="…" choice="…">…</Decision>` | Put context, options and evidence in rich children under Markdown headings. Choice is a short plain-text prop. |
| SkimDeep | `wrapper` | `<SkimDeep summary="…">…</SkimDeep>` | Keeps headings and nested blocks. Uses native details on the site. |
| TokenStrip | `block` | `<TokenStrip tokens={[{"name":"…","value":"…"}]} />` | Name and value are plain text. |
| Figure | `block` | `<Figure src="…" alt="…" caption="…" />` | Local upload. Plain-text caption. |
| Gallery | `repeating` | `<Gallery>` with Figure children and `</Gallery>` | The Insert button appends. Select a Figure label before dragging. |
| Video | `block` | `<Video src="…" poster="…" caption="…" />` | HTTPS video URL and required local poster. Native controls, no autoplay, preload none. |
| Compare | `block` | `<Compare before="…" beforeAlt="…" after="…" afterAlt="…" />` | Keyboard-operated native range with CSS anchor positioning in Chromium. Other engines can display both images in sequence. |
| Embed | `block` | `<Embed lab="…" />` | Type the lab slug. The build looks up the entry and fails for an unknown or delisted slug. The fixture links to the lab from its poster. |

All three draft structures open and preserve their content. Rail's expression is a JSON literal array of objects. Keystatic rewrites equivalent hand-spaced expressions with compact JSON and quoted keys. A Decision containing SkimDeep, fourth-level headings, paragraphs and a Figure gallery uses the exact supported structure. SkimDeep with a second-level heading, paragraphs and a Figure also uses the exact supported structure. Canonically formatted instances of all three are in Orbital's byte-identical save check.

Keystatic accepts registered blocks, Markdown and literal props. Do not emit MDX imports, raw HTML or expressions that require evaluation. The scaffold's editor uses Figure for local images and disables plain Markdown images. Cross-field constraints such as card study type, timeline order and the video thumbnail poster requirement are checked by the build. The editor shows flat controls for those fields.

## Empty values and schema changes

| Field kind | Empty value written | Handling |
| --- | --- | --- |
| Text | Key omitted. Alt fields keep `''` where the Zod key is required and a decorative image is allowed. | Keep optional text keys absent. |
| URL | Key omitted. | No schema change. |
| Select | Built-in select always writes a value. The optional Study select maps None to an omitted key. | No schema change. |
| Relationship | Key omitted. | No schema change. |
| Date | The scaffold has no editable date field. The lab fixture uses `date: '2026-12-08'`. | Astro reads the quoted form as a string. |
| Image | Key omitted when empty. | Required image fields use required upload controls. |
| Nested object | `{}` when none of its child keys are written. | Timeline normalises this to missing. SEO already accepts `{}`. |
| Array | `[]`. | Keep it in canonical files. |

Only A schema change. The helper maps exactly an empty plain object to `undefined`. A partial timeline still has to pass the original validation. The parsed type stays the same.

```diff
- timeline: z.strictObject({ start: period, end: … }).optional(),
+ timeline: z.preprocess(
+   emptyObjectAsUndefined,
+   z.strictObject({ start: period, end: … }).optional(),
+ ),
```

## Bulk migration handoff

- Reuse the folder and asset conventions. Preserve the frozen slugs. Keep private entries outside the public repo and exclude the original Team field. Review screenshots for readable names and emails before copying them.
- Use LF, a final newline, Keystatic field order, two-space JSON with the `items` envelope, and js-yaml's default dump for frontmatter. Preserve `[]` arrays and empty timeline and SEO objects. Omit empty optional leaves.
- Emit registered MDX blocks in schema prop order with the serialiser's spacing. Keep body prose in children and quote single-line string attributes. Use compact JSON in expression attributes. Compare a copied entry with its source before a bulk commit, especially if captions contain quotes or entity-like text.
- The round-trip fixture body is placeholder copy. Import mapping and export captions are reusable evidence. The owner-approved case-study copy is a separate input.

Node 24.18.0, Astro 7.4.14, MDX 8.1.6, Keystatic Core 0.6.10, Keystatic Astro 6.0.0, Astro React 7.1.9, React and React DOM 19.2.7, Playwright 1.65.2, TypeScript 6.0.3, sharp 0.35.6 and js-yaml 4.3.3 are pinned. The lockfile records the remaining tooling and transitive versions.
