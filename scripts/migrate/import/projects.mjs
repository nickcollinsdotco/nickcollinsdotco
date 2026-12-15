import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { outputRoot } from "../export/common.mjs";
import reviewedCopy from "./reviewed-copy.json" with { type: "json" };
import reviewed from "./reviewed.json" with { type: "json" };

const site = fileURLToPath(new URL("../../../apps/site/", import.meta.url));
const require = createRequire(join(site, "package.json"));
const { dump } = require("js-yaml");
const sharp = require("sharp");
const { decodeHTML } = require("entities");

const studies = { orbital: "overview", "orbital-rule-engine": "deep-dive",
  "orbital-design-system": "deep-dive", skilling: "standalone", "skiller-whale": "standalone" };
const skilling = "skilling-onboarding-2.0";
const value = (row, field) => row.fields[field]?.value;
const json = async (path) => JSON.parse(await readFile(path, "utf8"));
const checksum = (bytes) => createHash("sha256").update(bytes).digest("hex");

function timeline(input) {
  if (!input) return {};
  const periods = input.split(/\s*[-–]\s*/).map((part) =>
    part.trim().replace(/^(Q[1-4]) (\d{4})$/, "$2-$1"));
  if (periods.length > 2 || periods.some((part) => !/^\d{4}(-Q[1-4])?$/.test(part))) return {};
  return { start: periods[0], end: periods[1] };
}

function summary(input) {
  if (input.length <= 240) return input;
  const sentence = input.slice(0, 240).match(/^.*[.!?](?=\s|$)/s);
  if (!sentence) throw Error("No complete sentence fits summary");
  return sentence[0];
}

function frontmatter(row, slug, order, thumbnail) {
  const field = (name) => value(row, name)?.trim() || undefined;
  const study = studies[slug];
  // These template rows have placeholder clients and dates after the Skilling role ended.
  const template = ["skilling-rebrand", "skilling-design-system"].includes(slug);
  const tags = (field("0 Category") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean);
  return {
    title: slug === "skilling" ? field("2 Client") : field("0 Project Title"),
    kind: study ? "case-study" : "card",
    study, overview: study === "deep-dive" ? "orbital" : undefined,
    draft: study ? "v0" : "final",
    status: slug === "orbital" ? "shipped" : field("1 Status").toLowerCase().replaceAll(" ", "-"),
    featured: value(row, "Featured") === true, visibility: "public", order,
    timeline: template ? {} : timeline(field("2 Timeline (Date)")),
    client: template ? undefined : field("2 Client"),
    role: field("2 My Role"), platform: field("2 Platform"), category: tags[0], tags, skills: [],
    summary: summary(field("1 Short Description")), thumbnail,
    links: ["2 Button 1", "2 Button 2"].map(field).filter((url) => url?.startsWith("https://"))
      .map((href) => ({ label: href, href })),
    seo: {},
  };
}

function markdown(html) {
  if (!html) return "";
  const text = html.replace(/<p[^>]*>\s*<br[^>]*>\s*<\/p>/g, "")
    .replace(/<\/?strong>/g, "**").replace(/<p[^>]*>/g, "").replace(/<\/p>/g, "\n\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gs, (_, content) => "* " + content.trim().replace(/\n\n/g, "\n\n  ") + "\n")
    .replace(/<\/?ul>/g, "").replace(/[ \t]+\n/g, "\n").trim();
  if (/<\/?\w+[^>]*>/.test(text)) throw Error("Unexpected rich text markup");
  return decodeHTML(text);
}

function attribute(name, text) {
  return `${name}="${text.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`;
}

function section(row, images) {
  const figure = ({ src, alt, caption }) => "<Figure " +
    [attribute("src", src), attribute("alt", alt), ...(caption ? [attribute("caption", caption)] : [])].join(" ") + " />";
  const gallery = (name) => {
    const figures = images.filter((img) => img.field.startsWith(name + " ")).map((img) => "  " + figure(img));
    return figures.length ? "<Gallery>\n" + figures.join("\n\n") + "\n</Gallery>" : "";
  };
  return [
    row.slug === "skiller-whale" ? value(row, "1 Short Description").trim() :
      row.slug === "skilling-trader" ? "" : markdown(value(row, "2 Long Description")),
    gallery("Gallery Featured"), gallery("Gallery Pre Results"),
    ...["Challenge", "Objectives", "Approach", "Results"].map((heading) => {
      const copy = markdown(value(row, heading + " Long"));
      return copy ? "## " + heading + "\n\n" + copy : "";
    }), gallery("Gallery Post Results"), ...images.filter((img) => img.field.startsWith("Image ")).map(figure),
  ].filter(Boolean).join("\n\n");
}

function sourceImage(row, field) {
  const gallery = /^(Gallery .+) (\d+)$/.exec(field);
  if (!gallery) return value(row, field);
  return Object.values(value(row, gallery[1])[Number(gallery[2]) - 1].fieldData).find((item) => item.type === "image").value;
}

async function media(row, slug, assets, index, manifest, allow, files, thumbnailNeeded) {
  const images = [];
  let thumbnail;
  for (const [field, digest] of Object.entries(allow[row.slug] ?? {})) {
    const source = sourceImage(row, field);
    const video = field === "0 Thumbnail VIDEO";
    const url = typeof source === "string" ? source : source.url;
    const asset = index.get(url);
    if (!asset || !manifest.has(url)) throw Error(`Missing asset for ${slug} ${field}`);
    let bytes;
    if (video && !asset.sha256) {
      if (new URL(url).hostname !== "framerusercontent.com") throw Error("Unexpected video host");
      const response = await fetch(url);
      if (!response.ok) throw Error(`Video download failed: ${response.status}`);
      bytes = Buffer.from(await response.arrayBuffer());
    } else {
      if (asset.sha256 !== digest) throw Error(`Review changed asset: ${slug} ${field}`);
      bytes = await readFile(join(assets, "blobs", digest + "." + asset.format));
    }
    if (bytes.length !== asset.bytes || checksum(bytes) !== digest) throw Error(`Unreviewed asset: ${slug} ${field}`);
    let ext = asset.format;
    if (video) {
      const temp = await mkdtemp(join(tmpdir(), "project-poster-"));
      try {
        const input = join(temp, "source.mp4");
        await writeFile(input, bytes);
        bytes = execFileSync("ffmpeg", ["-loglevel", "error", "-i", input, "-vf",
        "blackframe=amount=0:threshold=32,metadata=select:key=lavfi.blackframe.pblack:function=less:value=98",
        "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "pipe:1"], { maxBuffer: 32_000_000 });
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
      ext = "png";
    }
    const meta = await sharp(bytes).metadata();
    if (ext === "gif" || Math.max(meta.width, meta.height) > 2400) {
      let image = sharp(bytes).resize(2400, 2400, { fit: "inside", withoutEnlargement: true });
      if (ext === "gif" || ext === "png") {
        image = image.webp({ lossless: true, effort: 6 });
        ext = "webp";
      }
      bytes = await image.toBuffer();
    }
    const isThumb = thumbnailNeeded && !thumbnail;
    const filename = isThumb ? "thumbnail/src." + ext : field.toLowerCase().replaceAll(" ", "-") + "." + ext;
    const path = "src/content/projects/" + slug + "/" + filename;
    const number = field.match(/\d+$/)?.[0] ?? 1;
    const caption = field.startsWith("Image ") ? value(row, "Caption " + number)?.trim() : undefined;
    const alt = source.altText?.trim() || caption || value(row, "0 Project Title") + ", image " + number;
    files.set(path, bytes);
    const src = "/" + path;
    images.push({ field, src, alt, caption });
    if (isThumb) {
      thumbnail = { src, alt };
      if (video) {
        const poster = path.replace("/src.", "/poster.");
        files.set(poster, bytes);
        Object.assign(thumbnail, { video: url, poster: "/" + poster });
      }
    }
  }
  return { images, thumbnail };
}

export async function importProjects({ exportDir = outputRoot(), siteDir = site, allow = reviewed } = {}) {
  const assets = join(dirname(exportDir), "assets");
  const [collection, inventory, manifest] = await Promise.all([
    json(join(exportDir, "collections/projects.json")), json(join(assets, "index.json")), json(join(exportDir, "manifest.json")),
  ]);
  const index = new Map(inventory.assets.map((asset) => [asset.url, asset]));
  const urls = new Set(manifest.assets.map(({ url }) => url));
  const rows = collection.items.filter((row) => !row.draft && !value(row, "Hidden") && Object.hasOwn(allow, row.slug));
  const ordered = rows.filter((row) => row.slug !== "skilling-trader")
    .sort((a, b) => value(a, "#") - value(b, "#"));
  const files = new Map();
  for (const [order, row] of ordered.entries()) {
    const slug = row.slug === skilling ? "skilling" : row.slug;
    const sources = slug === "skilling" ? [row, rows.find((item) => item.slug === "skilling-trader")] : [row];
    let thumbnail;
    const sections = [];
    for (const source of sources) {
      const result = await media(source, slug, assets, index, urls, allow, files, !thumbnail);
      thumbnail ??= result.thumbnail;
      if (studies[slug]) {
        if (sources.length > 1) sections.push("## " + value(source, "0 Project Title"));
        sections.push(section(source, result.images));
      }
    }
    if (!thumbnail) throw Error(`Missing reviewed thumbnail for ${slug}`);
    const data = frontmatter(row, slug, order + 1, thumbnail);
    const body = sections.filter(Boolean).join("\n\n");
    const mdx = `---\n${dump(data)}---\n${body ? body + "\n" : ""}`;
    if (allow === reviewed && checksum(mdx) !== reviewedCopy[slug]) {
      throw Error(`Review changed public copy for ${slug} before updating its digest`);
    }
    files.set(`src/content/projects/${slug}/index.mdx`, mdx);
  }
  const bytes = [...files.values()].filter(Buffer.isBuffer).reduce((sum, buffer) => sum + buffer.length, 0);
  if (bytes >= 40_000_000) {
    for (const [path, data] of files) {
      if (Buffer.isBuffer(data) && data.length >= 1_000_000) console.error(path, data.length);
    }
    throw Error(`Media totals ${bytes} bytes`);
  }
  for (const [path, data] of files) {
    await mkdir(dirname(join(siteDir, path)), { recursive: true });
    await writeFile(join(siteDir, path), data);
  }
  return { entries: ordered.length, bytes };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await importProjects());
}
