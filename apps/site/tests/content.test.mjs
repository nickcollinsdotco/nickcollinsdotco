import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { test } from "node:test";
import { brotliCompressSync } from "node:zlib";
import { load } from "js-yaml";
import ts from "typescript";
import { parseItems } from "../src/content/aggregate.mjs";
import { importProjects } from "../../../scripts/migrate/import/projects.mjs";
import { build, built, content, pathsFrom, site } from "./support.mjs";

test("aggregate rows must have unique top-level string IDs", () => {
  for (const row of [{ value: { id: "nested" } }, { slug: "alias" }, { id: 1 }, { id: "" }]) {
    assert.throws(() => parseItems(JSON.stringify({ items: [row] })), /top-level string id/);
  }
  assert.throws(() => parseItems('{"items":[{"id":"one"},{"id":"one"}]}'), /Duplicate id "one"/);
  assert.deepEqual(parseItems('{"items":[{"id":"one"}]}'), [{ id: "one" }]);
});

function frozenSlugs(source, constant) {
  const statement = source.statements.flatMap((node) =>
    ts.isVariableStatement(node) ? [...node.declarationList.declarations] : [],
  ).find(({ name }) => name.getText(source) === constant);
  assert.ok(statement && ts.isAsExpression(statement.initializer));
  const { expression } = statement.initializer;
  assert.ok(ts.isArrayLiteralExpression(expression));
  return new Set(expression.elements.map((element) => {
    assert.ok(ts.isStringLiteral(element));
    return element.text;
  }));
}

test("all content builds under Zod with frozen slugs, canonical pages and approved inline scripts", async () => {
  await build();
  const schema = ts.createSourceFile("schema.ts", await readFile(join(content, "schema.ts"), "utf8"), ts.ScriptTarget.Latest);
  const caseStudies = frozenSlugs(schema, "CASE_STUDY_SLUGS");
  const cards = frozenSlugs(schema, "CARD_SLUGS");
  const files = await pathsFrom(join(content, "projects"));
  const ids = new Set();
  for (const path of files.filter((name) => /\.mdx?$/.test(name))) {
    assert.equal(basename(path), "index.mdx");
    const id = basename(dirname(path));
    ids.add(id);
    const data = load((await readFile(path, "utf8")).split("---\n")[1]);
    assert.ok((data.kind === "case-study" ? caseStudies : cards).has(id), `Unexpected project ID ${id}`);
  }
  assert.deepEqual(ids, new Set([...caseStudies, ...cards]));
  const output = join(site, "dist");
  const dist = (await pathsFrom(output)).map((path) => relative(output, path).replaceAll("\\", "/"));
  const htmlFiles = dist.filter((path) => path.endsWith(".html"));
  for (const path of ["index.html", "projects.html", "playground.html", "projects/orbital.html", "about.html", "stack.html", "contact.html", "404.html"]) {
    assert.ok(htmlFiles.includes(path), `Missing ${path}`);
  }
  assert.ok(dist.every((path) => !/(?:^|\/)(?:keystatic|api)(?:\/|\.|$)/.test(path)));
  assert.deepEqual(dist.filter(path => /\.m?js$/.test(path)).sort(), [
    "fx/bg-fx.js", "fx/tune.js", "fx/vendor/dialkit/browser.global.js",
  ]);
  let themeScript;
  for (const path of htmlFiles) {
    let html = await built(path);
    if (path === "index.html") {
      const hero = '<script defer src="/fx/bg-fx.js"></script>';
      assert.ok(html.includes(hero));
      html = html.replace(hero, "");
    }
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length, ["404.html", "playground.html"].includes(path) ? 2 : 1, path);
    const [theme, extra] = scripts;
    if (extra) {
      const viewer = path === "playground.html";
      assert.match(extra[1], viewer ? /id="playground-viewer"/ : /id="nearest-match"/);
      assert.doesNotMatch(extra[1], /\bsrc=/);
      assert.ok(brotliCompressSync(extra[2]).length < (viewer ? 4000 : 1000), path);
    }
    const [, attributes, source] = theme;
    assert.match(attributes, /id="theme-choice"/);
    assert.doesNotMatch(attributes, /\bsrc=/);
    assert.ok(Buffer.byteLength(source) < 2000, path);
    themeScript ??= source;
    assert.equal(source, themeScript, path);
    assert.doesNotMatch(html, /\son\w+=|<astro-island\b|(?:href|src)="[^"]*\.(?:m?js)(?:[?"#])/i);
    assert.match(html, /rel="canonical" href="https:\/\/www\.nickcollins\.co\//);
  }
  const home = await built("index.html");
  const side = home.match(/<table aria-label="Side projects">[\s\S]*?<\/table>/)[0];
  const stealth = JSON.parse(await readFile(join(content, "stealth-projects.json"), "utf8")).items;
  for (const { name, mask } of stealth) {
    const row = side.split("<tr").find((part) => part.includes(`>${name}<`));
    assert.ok(row?.includes(`<p>${mask}</p>`), name);
    assert.doesNotMatch(row, /<a\b/, name);
  }
  const listing = await built("projects.html");
  for (const card of cards) {
    assert.ok(listing.includes(`id="${card}"`), card);
  }
  assert.deepEqual(htmlFiles.filter((file) => file.startsWith("projects/")).sort(),
    [...caseStudies].map((slug) => `projects/${slug}.html`).sort());
  let total = 0;
  for (const path of dist) total += (await stat(join(output, path))).size;
  console.log(`Build: ${total} bytes, ${htmlFiles.length} HTML files, ${Buffer.byteLength(themeScript)} inline JavaScript bytes per page`);
});

test("Orbital import is byte-identical across runs", async () => {
  const work = await mkdtemp(join(tmpdir(), "orbital-import-"));
  try {
    const exportDir = join(work, "export");
    const siteDir = join(work, "site");
    const assets = join(work, "assets");
    const bytes = await readFile(join(content, "labs/fixture-lab/poster/src.png"));
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    await mkdir(join(exportDir, "collections"), { recursive: true });
    await mkdir(join(assets, "blobs"), { recursive: true });
    await writeFile(join(assets, "blobs", `${sha256}.png`), bytes);

    const data = {
      "0 Project Title": "Orbital test",
      "1 Short Description": "Fixture summary.\n",
      "1 Status": "WIP",
      "0 Category": "Product Design, Software",
      "2 Client": "Fixture client",
      "2 Timeline (Date)": "Q4 2023 - Q1 2026",
      "2 Platform": "Desktop Web",
      "2 Team": "Team field exclusion marker",
    };
    const fields = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, { value }]));
    const index = { assets: [] };
    const allow = { orbital: {} };
    const manifest = { assets: [] };
    for (const number of [1, 6, 7]) {
      const url = `https://example.com/image-${number}.png`;
      allow.orbital[`Image ${number}`] = sha256;
      manifest.assets.push({ url });
      index.assets.push({ url, sha256, bytes: bytes.length, format: "png" });
      fields[`Image ${number}`] = { value: { url, altText: `Fixture image ${number}` } };
      fields[`Caption ${number}`] = { value: `Fixture caption ${number}.` };
    }
    for (const [path, value] of [
      [join(assets, "index.json"), index],
      [join(exportDir, "manifest.json"), manifest],
      [join(exportDir, "collections/projects.json"), { items: [{ slug: "orbital", draft: false, fields }] }],
    ]) await writeFile(path, JSON.stringify(value));

    await importProjects({ exportDir, siteDir, allow });
    const first = await pathsFrom(siteDir);
    const original = await Promise.all(first.map((path) => readFile(path)));
    await importProjects({ exportDir, siteDir, allow });
    assert.deepEqual(await pathsFrom(siteDir), first);
    assert.deepEqual(await Promise.all(first.map((path) => readFile(path))), original);
    const mdx = (await readFile(join(siteDir, "src/content/projects/orbital/index.mdx"), "utf8"));
    assert.doesNotMatch(mdx, /Team field exclusion marker/);
    assert.match(mdx, /Fixture caption 7\./);
    assert.match(mdx, /start: 2023-Q4\n  end: 2026-Q1/);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
});
