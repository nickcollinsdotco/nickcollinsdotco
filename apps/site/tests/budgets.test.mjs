import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkBudgets, config } from "../scripts/budgets.mjs";
import { serveBuild } from "../scripts/lighthouse.mjs";

async function fixture(t, files) {
  const directory = await mkdtemp(join(tmpdir(), "site-budgets-"));
  t.after(() => rm(directory, { force: true, recursive: true }));
  for (const [name, content] of Object.entries(files)) {
    const path = join(directory, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  return directory;
}

function payload(blocks) {
  const bytes = Buffer.concat(Array.from({ length: blocks }, (_, index) =>
    createHash("sha256").update(String(index)).digest()));
  return 'globalThis.fixture = "' + bytes.toString("base64") + '";';
}

test("counts preload, static imports and re-exports once per URL, even across a cycle", async (t) => {
  const directory = await fixture(t, {
    "index.html": '<link href="/scripts/entry.js#preloaded" rel="MODULEPRELOAD">' +
      '<script type="module" src="/scripts/entry.js"></script>',
    "scripts/entry.js": 'export { value } from "./middle.js";',
    "scripts/middle.js": 'import "./entry.js"; import "./large.js"; export const value = 1;',
    "scripts/large.js": payload(1100),
  });
  const report = await checkBudgets(directory);
  const [page] = report.pages;
  assert.equal(report.passed, false);
  assert.equal(page.limit, 30000);
  assert.match(page.errors.join(), /against a 30000 B limit/);
  assert.deepEqual(page.contributors.map(({ source }) => source), [
    "/scripts/large.js", "/scripts/middle.js", "/scripts/entry.js",
  ]);
  assert.ok(page.gzipBytes > 0);
});

test("inline JavaScript can tip an otherwise passing page over budget", async (t) => {
  const directory = await fixture(t, {
    "index.html": '<script src="/entry.js"></script>\n<script>' + payload(475) + "</script>",
    "entry.js": payload(500),
  });
  const report = await checkBudgets(directory);
  const [page] = report.pages;
  assert.equal(report.passed, false);
  assert.match(page.errors.join(), /against a 30000 B limit/);
  assert.ok(page.contributors.every(({ brotliBytes }) => brotliBytes < 30000));
  assert.equal(page.contributors[1].source, "inline script <script> at 2:1");
});

test("resolves module URLs from an extensionless route and counts Astro island entry points", async (t) => {
  const directory = await fixture(t, {
    "projects/orbital.html": '<script type="module">import "./entry.js";</script>' +
      '<astro-island component-url="/component.js" renderer-url="/renderer.js"></astro-island>',
    "projects/entry.js": 'import "../shared.js?build=one";',
    "component.js": 'import "./shared.js?build=two";',
    "renderer.js": 'import "./shared.js?build=one#hash";',
    "shared.js": "export {};",
  });
  const report = await checkBudgets(directory);
  const [page] = report.pages;
  assert.equal(report.passed, true);
  assert.equal(page.class, "case-study");
  assert.equal(page.limit, 50000);
  assert.deepEqual(page.contributors.map(({ source }) => source).sort(), [
    "/component.js", "/projects/entry.js", "/renderer.js", "/shared.js?build=one",
    "/shared.js?build=two", "inline script <script> at 1:1",
  ]);
});

test("uses the first matching glob and reports a lab without enforcing a byte limit", async (t) => {
  const directory = await fixture(t, {
    "index.html": "<p>Home</p>",
    "projects.html": "<p>Projects</p>",
    "projects/orbital.html": "<p>Case study</p>",
    "playground.html": "<p>Playground</p>",
    "labs.html": "<p>Labs</p>",
    "labs/example.html": "<script>" + payload(1700) + "</script>",
  });
  const report = await checkBudgets(directory);
  assert.equal(report.passed, true);
  assert.deepEqual(Object.fromEntries(report.pages.map((page) => [page.route, page.class])), {
    "/": "standard",
    "/projects": "standard",
    "/projects/orbital": "case-study",
    "/playground": "playground",
    "/labs": "labs",
    "/labs/example": "labs",
  });
  const lab = report.pages.find(({ route }) => route === "/labs/example");
  assert.equal(lab.limit, null);
  assert.ok(lab.brotliBytes > 50000);
  const unclassified = await checkBudgets(directory, { ...config, routes: config.routes.slice(0, -1) });
  assert.equal(unclassified.passed, false);
  assert.deepEqual(unclassified.pages.find(({ route }) => route === "/").errors, ["No route class matched"]);
});

for (const [name, html, failure] of [
  ["external script", '<script src="//example.com/beacon.js"></script>', /third-party/],
  ["external module import", '<script type="module">import "https://example.com/entry.js";</script>', /third-party/],
  ["external literal dynamic import", '<script>import("https://example.com/entry.js");</script>', /third-party/],
  ["missing script", '<script src="/missing.js"></script>', /missing script/],
  ["deferred fx script", '<script defer src="/%66x/background.js"></script>', /eagerly references \/fx\/background.js/],
  ["fx preload", '<link rel="preload" as="fetch" href="/fx/background.js">', /eagerly references \/fx\/background.js/],
  ["fx module import", '<script type="module">import "/fx/background.js";</script>', /eagerly references \/fx\/background.js/],
  ["DialKit preload", '<link rel="modulepreload" href="/fx/vendor/dialkit/ui.js">', /references DialKit directly/],
  ["DialKit path in inline JavaScript", '<script>const url = "/fx/vendor/dialkit/ui.js";</script>', /references DialKit directly/],
  ["img without alt", '<IMG SRC="/thumbnail.png">', /requires alt/],
  ["video without poster", '<video preload="none"></video>', /requires a poster/],
  ["video with autoplay", '<video autoplay="false" preload="none" poster="/poster.webp"></video>', /must omit autoplay/],
  ["video with wrong preload", '<video poster="/poster.webp" preload="metadata"></video>', /requires preload="none"/],
  ["video with absent preload", '<video poster="/poster.webp"></video>', /requires preload="none"/],
  ["script in srcdoc", '<iframe srcdoc="&lt;script src=//example.com/in.js&gt;&lt;/script&gt;"></iframe>', /third-party/],
  ["base href", '<base href="https://example.com/">', /cannot set a base URL/],
  ["import map", '<script type="importmap">{}</script>', /unsupported script type importmap/],
]) {
  test("fails for " + name, async (t) => {
    const directory = await fixture(t, { "index.html": html });
    const report = await checkBudgets(directory);
    assert.equal(report.passed, false);
    assert.match(report.pages[0].errors.join(), failure);
  });
}

test("fails on reserved built paths before measuring the HTML under them", async (t) => {
  const directory = await fixture(t, {
    "index.html": "<p>Home</p>",
    "s/example/index.html": "<p>Fixture that must never appear in the report</p>",
    "keystatic/admin.js": "",
    "studio.html": "",
    "bakeoff/index.html": "",
  });
  const report = await checkBudgets(directory);
  assert.equal(report.passed, false);
  assert.deepEqual(report.errors, [
    "Forbidden build path under /bakeoff",
    "Forbidden build path under /keystatic",
    "Forbidden build path under /s",
    "Forbidden build path under /studio",
  ]);
  assert.deepEqual(report.pages.map(({ route }) => route), ["/"]);
});

test("ignores JSON data, comments and unreferenced effects and allows empty alt", async (t) => {
  const directory = await fixture(t, {
    "index.html": '<!-- <script src="/fx/example.js"></script> -->' +
      '<script type="application/ld+json">{"name":"Fixture"}</script>' +
      '<img alt="" src="/decoration.png"><video poster="/poster.webp" preload="none"></video>',
    "fx/example.js": payload(1600),
  });
  const report = await checkBudgets(directory);
  assert.equal(report.passed, true);
  assert.equal(report.pages[0].brotliBytes, 0);
  assert.equal(report.pages[0].gzipBytes, 0);
});

test("charges the separate loader that inserts an effect after the trigger", async (t) => {
  const directory = await fixture(t, {
    "index.html": '<script defer src="/loader.js"></script>',
    "loader.js": 'setTimeout(() => { const script = document.createElement("script");' +
      'script.src = "/fx/example.js"; document.head.append(script); }, 5000);',
    "fx/example.js": payload(1600),
  });
  const report = await checkBudgets(directory);
  assert.equal(report.passed, true);
  assert.deepEqual(report.pages[0].contributors.map(({ source }) => source), ["/loader.js"]);
});

test("Lighthouse server preserves canonical routes and serves a real 404", async (t) => {
  const directory = await fixture(t, {
    "index.html": "Home",
    "projects/orbital.html": "Orbital",
    "404.html": "The missing page",
    "chunk.js": "export {};",
  });
  const server = await serveBuild(directory);
  t.after(server.close);
  const get = (path, method = "GET") => fetch(server.origin + path, { redirect: "manual", method });
  const home = await get("/");
  assert.match(home.headers.get("content-type"), /^text\/html/);
  assert.equal(await home.text(), "Home");
  assert.equal(await (await get("/projects/orbital")).text(), "Orbital");
  assert.match((await get("/chunk.js")).headers.get("content-type"), /javascript/);
  for (const [path, status, target] of [
    ["/projects/orbital/?from=alias", 308, "/projects/orbital?from=alias"],
    ["/projects/orbital.html", 307, "/projects/orbital"],
  ]) {
    const response = await get(path);
    assert.equal(response.status, status);
    assert.equal(response.headers.get("location"), target);
  }
  for (const path of ["/404", "/404.html", "/missing", "/missing/"]) {
    const response = await get(path);
    assert.equal(response.status, 404);
    assert.match(response.headers.get("content-type"), /^text\/html/);
    assert.equal(await response.text(), "The missing page");
  }
  const head = await get("/missing", "HEAD");
  assert.equal(head.status, 404);
  assert.equal(await head.text(), "");
});
