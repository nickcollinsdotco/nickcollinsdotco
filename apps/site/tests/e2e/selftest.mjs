// npm run test:e2e:selftest. Plants one defect per check in a synthetic build and asserts that the
// right check, on the right page, catches it and that a clean page stays clean.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { applyKnown } from "./record.mjs";
import { runSuite } from "./suite.mjs";

const origin = "https://www.nickcollins.co";
const redirectMap = {
  canonicalHost: origin,
  rows: [{ path: "/old", to: "/clean", disposition: "redirect", status: 308 }],
  newRoutes: [{ path: "/labs/<slug>", served: true }],
};

function html(route, body, { head = "", noindex = false, heading = "<h1>Fixture</h1>" } = {}) {
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Fixture ${route}</title>
${noindex ? '<meta name="robots" content="noindex">' : ""}<link rel="canonical" href="${origin}${route}">
<link rel="icon" href="data:,">
<style>:root{color-scheme:light dark} html{background:Canvas;color:CanvasText} a,summary,button{display:inline-block;min-width:24px;min-height:24px} p a.inline{display:inline;min-width:0;min-height:0}</style>
${head}</head><body><a href="#main">Skip to content</a>
<main id="main" tabindex="-1">${heading}${body}</main></body></html>`;
}

// Everything a real page uses, done properly.
const clean = `<p>Read <a class="inline" href="/clean#end">this</a> first.</p>
<details><summary>More</summary><p>Detail.</p></details>
<label>Reveal <input type="range" style="height:24px"></label>
<video controls preload="none" poster="/poster.svg" aria-label="Fixture" width="300" height="200"></video>
<p><a href="/labs/anything">Lab</a></p><p id="end">End.</p>`;

// Page name, expected "check:rule", body and page options.
const planted = [
  ["dark-contrast", "axe:color-contrast", '<p class="faint">Faint in dark only.</p>',
    { head: "<style>@media (prefers-color-scheme: dark){.faint{color:#333;background:#222}}</style>" }],
  ["theme-contrast", "axe:color-contrast", '<p class="faint">Faint under data-theme only.</p>',
    { head: "<style>[data-theme=dark] .faint{color:#333;background:#222}</style>" }],
  ["trap", "keyboard:trap", '<button id="trap" type="button">Trap</button><button type="button">Never</button>' +
    '<script>trap.addEventListener("keydown", (e) => { if (e.key === "Tab") e.preventDefault(); });</script>'],
  ["no-ring", "keyboard:focus-visible", '<a href="/clean" style="outline:none">Clean</a>'],
  ["covered", "keyboard:obscured", '<a href="/clean">Clean</a><div style="position:fixed;inset:0"></div>'],
  ["details", "keyboard:details-toggle",
    "<details><summary onkeydown=\"event.preventDefault()\">More</summary><p>Detail.</p></details>"],
  ["video", "keyboard:video-preload-none",
    '<video controls poster="/poster.svg" aria-label="Fixture" width="300" height="200"></video>'],
  ["fragment", "links:missing-fragment", '<p><a href="/clean#nowhere">Clean</a></p>'],
  ["slash", "links:trailing-slash", '<p><a href="/clean/">Clean</a></p>'],
  ["redirect", "links:redirect-source", '<p><a href="/old">Old</a></p>'],
  ["missing", "links:missing-target", '<p><a href="/nothing">Nothing</a></p>'],
  ["insecure", "links:external-scheme", '<p><a href="http://example.com/">Example</a></p>'],
  ["booking", "links:booking-or-file-host", '<p><a href="https://calendly.com/example">Book</a></p>'],
  ["opener", "links:noopener", '<p><a href="https://example.com/" target="_blank">Example</a></p>'],
  ["lists-unlisted", "indexing:unlisted-linked", '<p><a href="/projects/secret">Secret</a></p>'],
  ["small", "touch:target-size", '<button type="button" style="width:20px;height:20px;min-width:0;min-height:0;padding:0" aria-label="Small"></button>'],
  ["two-h1", "smoke:one-h1", "<h1>Second</h1>"],
  ["wide", "smoke:horizontal-scroll", '<div style="width:600px">Wide.</div>'],
  ["console", "smoke:console-error", '<script>console.error("planted")</script>'],
  ["third-party", "smoke:external-request", '<img src="https://example.com/a.png" alt="">'],
];

const root = await mkdtemp(join(tmpdir(), "e2e-selftest-"));
try {
  const write = async (path, text) => {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  };
  await write("dist/poster.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="3" height="2"/>');
  await write("dist/clean.html", html("/clean", clean));
  await write("dist/404.html", html("/404", "<p>Not found.</p>", { noindex: true }));
  for (const [name, , body, options] of planted) await write("dist/" + name + ".html", html("/" + name, body, options));
  // Unlisted without noindex, and a delisted entry that was built anyway.
  for (const [slug, visibility] of [["secret", "unlisted"], ["gone", "delisted"]]) {
    await write("content/projects/" + slug + "/index.mdx", "---\nkind: case-study\nvisibility: " + visibility + "\n---\n");
    await write("dist/projects/" + slug + ".html", html("/projects/" + slug, ""));
  }
  planted.push(["projects/secret", "indexing:unlisted-noindex"], ["projects/gone", "indexing:delisted-built"]);

  const result = await runSuite({ dist: join(root, "dist"), contentDir: join(root, "content"), redirectMap });
  const found = (page) => result.failures.filter((failure) => failure.page === page);
  const missed = planted.filter(([name, id]) => !found("/" + name).some((failure) => failure.id === id));
  for (const [name, id] of planted) {
    console.log((missed.some((m) => m[0] === name) ? "MISSED " : "caught ") + id + " on /" + name);
  }
  for (const [name] of missed) console.log("/" + name, found("/" + name).map((f) => f.id + " " + f.detail));
  assert.equal(missed.length, 0, "planted defects went unnoticed");
  assert.deepEqual([...found("/clean"), ...found("/404")], [], "false positives on a clean page");
  const dark = found("/dark-contrast").find((failure) => failure.id === "axe:color-contrast");
  assert.ok(dark.variants.every((variant) => /dark|data-theme light/.test(variant)), "contrast failure is dark only");
  assert.ok(!dark.variants.some((variant) => / light(,|$)/.test(variant) && !variant.includes("data-theme")));

  // The known-failures file: matched, stale and invalid entries.
  const failures = [{ page: "/a", id: "smoke:one-h1" }];
  const entry = { check: "smoke:one-h1", page: "/a", reason: "Because.", owner: "templates" };
  assert.deepEqual(applyKnown(failures, [entry], ["/a"]).unexpected, []);
  assert.deepEqual(applyKnown(failures, [entry], ["/a"]).problems, []);
  assert.match(applyKnown([], [entry], ["/a"]).problems[0], /now passes/);
  assert.match(applyKnown(failures, [{ ...entry, page: "*" }], ["/a", "/b"]).problems[0], /now passes on \/b/);
  assert.match(applyKnown(failures, [{ ...entry, reason: " " }], ["/a"]).problems[0], /no reason/);
  assert.equal(applyKnown(failures, [{ ...entry, reason: "" }], ["/a"]).unexpected.length, 1);
  assert.match(applyKnown(failures, [{ ...entry, check: "smoke" }], ["/a"]).problems[0], /<check>:<rule>/);
  console.log("Self-test passed: " + planted.length + " planted defects, " +
    (result.durationMs / 1000).toFixed(1) + " s");
} finally {
  await rm(root, { recursive: true, force: true });
}
