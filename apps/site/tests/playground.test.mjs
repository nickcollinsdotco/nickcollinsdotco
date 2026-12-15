import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "parse5";
import sharp from "sharp";
import { build, built, content, site } from "./support.mjs";

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}
const attrs = node => Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));

test("Playground keeps the public editor order within featured and order groups", async () => {
  const { items } = JSON.parse(await readFile(join(content, "playground.json"), "utf8"));
  const expected = items.filter(item => item.keep && item.visibility === "public")
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);
  await build();
  const nodes = [...elements(parse(await built("playground.html")))];
  const grid = nodes.find(node => attrs(node).class === "play-grid");
  const links = [...elements(grid)].filter(node => node.tagName === "a");
  assert.equal(links.length, expected.length);
  assert.ok(nodes.some(node => node.tagName === "dialog"));
  assert.ok(!nodes.some(node => node.tagName === "video"), "Do not load video on initial render");

  for (const [index, { alt, media, id }] of expected.entries()) {
    const link = links[index];
    const image = attrs([...elements(link)].find(node => node.tagName === "img"));
    assert.equal(image.alt, alt, id);
    assert.ok(alt.trim(), id);
    assert.ok(image.srcset && image.sizes && Number(image.width) && Number(image.height), id);
    assert.equal(image.loading, "lazy");
    if (media.video) assert.equal(attrs(link).href, media.video);
    else assert.match(attrs(link).href, /^\/_astro\//);
    const metadata = await sharp(join(site, media.src)).metadata();
    assert.ok(Math.max(metadata.width, metadata.height) <= 2400, id);
    assert.equal(metadata.pages ?? 1, 1, id);
  }
});
