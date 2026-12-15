import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { outputRoot } from "../export/common.mjs";

const site = fileURLToPath(new URL("../../../apps/site/", import.meta.url));
const { dump } = createRequire(join(site, "package.json"))("js-yaml");
const projectDirectory = "src/content/projects/orbital";
const publicRoot = `/${projectDirectory}`;
const statuses = new Map([
  ["SHIPPED", "shipped"], ["WIP", "wip"], ["CANCELLED", "cancelled"],
  ["ON HOLD", "on-hold"], ["INFO", "info"],
]);

function quarter(value) {
  const match = /^(Q[1-4]) (\d{4})$/.exec(value);
  if (!match) throw new Error("Expected an Orbital timeline formatted as quarter and year");
  return `${match[2]}-${match[1]}`;
}

function text(fields, key) {
  const value = fields[key]?.value;
  if (typeof value !== "string" || !value.trim()) throw new Error(`Missing Orbital field "${key}"`);
  return value.trim();
}

function frontmatter(fields, thumbnail) {
  const tags = text(fields, "0 Category").split(",").map((tag) => tag.trim());
  const status = statuses.get(text(fields, "1 Status"));
  if (!status) throw new Error("Unexpected Orbital status");
  const [start, end] = text(fields, "2 Timeline (Date)").split(" - ").map(quarter);

  return {
    title: text(fields, "0 Project Title"),
    kind: "case-study",
    study: "overview",
    draft: "v0",
    status,
    featured: false,
    visibility: "unlisted",
    order: 1,
    timeline: { start, end },
    client: text(fields, "2 Client"),
    role: "Embedded design owner",
    platform: text(fields, "2 Platform"),
    category: tags[0],
    tags,
    skills: [],
    summary: text(fields, "1 Short Description"),
    thumbnail: { src: thumbnail.src, alt: thumbnail.alt },
    links: [],
    seo: {},
  };
}

function attribute(name, value) {
  const escaped = value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\n", "&#xA;");
  return `${name}="${escaped}"`;
}

function figure({ src, alt, caption }) {
  return `<Figure ${attribute("src", src)} ${attribute("alt", alt)} ${attribute("caption", caption)} />`;
}

function body([list, market, editor], video) {
  return `Fixture copy for the editor round trip. Not the case study.

<Rail role="Embedded design owner" timeline="2023-Q4 to 2026-Q1" stats={[{"value":"3","label":"Fixture gallery images"}]} />

<Decision title="Fixture decision" choice="Use three gallery images.">
  <SkimDeep summary="Read the fixture detail">
    #### Context

    This section exercises the editor.

    #### Options

    The fixture uses a gallery and a standalone figure.

    #### Evidence

    <Gallery>
      ${figure(list)}

      ${figure(market)}

      ${figure(editor)}
    </Gallery>
  </SkimDeep>
</Decision>

<SkimDeep summary="Read the standalone figure">
  ## Fixture figure

  This figure also appears in the gallery.

  ${figure(editor)}
</SkimDeep>

<TokenStrip tokens={[{"name":"Fixture token","value":"example"}]} />

<Compare before="${list.src}" beforeAlt="${list.alt}" after="${editor.src}" afterAlt="${editor.alt}" />

<Video src="${video}" poster="${market.src}" caption="Steelhat Studio thumbnail video used as a fixture." />

<Embed lab="fixture-lab" />
`;
}

async function json(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

async function reviewedImage(fields, assets, index, number, name) {
  const image = fields[`Image ${number}`]?.value;
  const indexed = index.assets.find(({ url }) => url === image?.url);
  if (!indexed || indexed.format !== "png" || !/^[a-f0-9]{64}$/.test(indexed.sha256)) {
    throw new Error(`Missing verified PNG for Orbital Image ${number}`);
  }
  const bytes = await readFile(join(assets, "blobs", `${indexed.sha256}.png`));
  if (bytes.length !== indexed.bytes || createHash("sha256").update(bytes).digest("hex") !== indexed.sha256) {
    throw new Error(`Asset integrity check failed for Orbital Image ${number}`);
  }
  return {
    name,
    bytes,
    src: `${publicRoot}/${name}`,
    alt: image.altText,
    caption: text(fields, `Caption ${number}`),
  };
}

export async function importOrbital({ exportDir = outputRoot(), siteDir = site } = {}) {
  const assets = join(dirname(exportDir), "assets");
  const [projects, index, manifest] = await Promise.all([
    json(join(exportDir, "collections/projects.json")),
    json(join(assets, "index.json")),
    json(join(exportDir, "manifest.json")),
  ]);
  const orbital = projects.items.find(({ slug }) => slug === "orbital");
  if (!orbital || orbital.draft || orbital.fields.Hidden?.value) throw new Error("No public Orbital source row");
  const standIn = manifest.assets.find(({ kind, refs }) => kind === "video" && refs.some(
    ({ source, slug, field }) => source === "projects" && slug === "steelhat-studio" && field === "0 Thumbnail VIDEO",
  ));
  if (!standIn || new URL(standIn.url).protocol !== "https:") throw new Error("Missing Steelhat Studio video URL");

  // This allowlist contains only the screenshots reviewed for readable personal data.
  const images = await Promise.all([
    reviewedImage(orbital.fields, assets, index, 1, "entry-list.png"),
    reviewedImage(orbital.fields, assets, index, 6, "thumbnail/src.png"),
    reviewedImage(orbital.fields, assets, index, 7, "field-editor.png"),
  ]);
  const mdx = `---\n${dump(frontmatter(orbital.fields, images[1]))}---\n${body(images, standIn.url)}`;
  const target = join(siteDir, projectDirectory);

  await mkdir(join(target, "thumbnail"), { recursive: true });
  for (const { name, bytes } of images) await writeFile(join(target, name), bytes);
  await writeFile(join(target, "index.mdx"), mdx);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await importOrbital();
}
