import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { assets, json, sheet, source, validBlob } from "./common.mjs";

const manifest = await json(join(source, "manifest.json"));
const index = await json(join(assets, "index.json"));
const rows = [...index.assets, ...index.errors];
assert.deepEqual(
  rows.map((a) => a.url).sort(),
  manifest.assets.map((a) => a.url).sort(),
  "URL coverage mismatch",
);
const blobs = new Map();
for (const row of index.assets) {
  if (!row.localPath) {
    assert(!row.sha256 && row.kind !== "image", "Missing image or hashed file");
    continue;
  }
  if (blobs.has(row.localPath))
    assert.equal(blobs.get(row.localPath), row.bytes);
  else assert(await validBlob(row), "Invalid blob for " + row.url);
  blobs.set(row.localPath, row.bytes);
}
assert.deepEqual(
  (await readdir(join(assets, "blobs"))).map((n) => "blobs/" + n).sort(),
  [...blobs.keys()].sort(),
  "Unexpected blobs",
);

const items = (await json(join(source, "collections/playground.json"))).items;
assert.equal(items.length, 171);
const expected = items.map((i) => ({
  slug: i.slug,
  title: i.fields.Title?.value || i.slug,
  keep: true,
  note: "",
}));
assert.deepEqual(await json(join(sheet, "keep-list.template.json")), expected);
const html = await readFile(join(sheet, "index.html"), "utf8");
const entries = [
  ...html.matchAll(/<article data-slug="([^"]*)"[^>]*>([\s\S]*?)<\/article>/g),
];
assert.equal(entries.length, items.length);
for (const [i, match] of entries.entries()) {
  const slug = match[1].replace(
    /&(amp|quot|lt|gt|#39);/g,
    (_, k) => ({ amp: "&", quot: '"', lt: "<", gt: ">", "#39": "'" })[k],
  );
  assert.equal(slug, items[i].slug);
  const thumb = match[2].match(/<img [^>]*src="(thumbs\/\d+\.webp)"/)?.[1];
  assert(thumb, "Missing thumbnail for " + slug);
  const meta = await sharp(join(sheet, thumb)).metadata();
  assert.equal(meta.width, 320);
  assert.equal(meta.format, "webp");
}
console.log(
  "Verified %d URLs, %d blobs and %d contact-sheet entries. Fetch errors: %d.",
  rows.length,
  blobs.size,
  entries.length,
  index.errors.length,
);
if (index.errors.length) process.exitCode = 1;
