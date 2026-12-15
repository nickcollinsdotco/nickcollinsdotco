import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";
import { workIds, educationIds, toolIds, importPages } from "../../../scripts/migrate/import/pages.mjs";
import { astro, content, site } from "./support.mjs";

const pages = ["about", "contact", "stack"];
const files = [...pages.map(id => `pages/${id}/index.mdx`), "experience.json", "stack.json", "site.json"];
const snapshot = dir => Promise.all(files.map(file => readFile(join(dir, file))));

test("public page fixtures and singletons retain their IDs, order and contact decisions", async () => {
  const values = await snapshot(content);
  for (const bytes of values) {
    assert.ok(!bytes.includes(13));
    assert.equal(bytes.at(-1), 10);
  }
  for (const bytes of values.slice(3, 5)) {
    const { items } = JSON.parse(bytes);
    for (const key of ["id", "order"]) assert.equal(new Set(items.map(item => item[key])).size, items.length);
  }
  const { items: jobs } = JSON.parse(values[3]);
  assert.deepEqual(jobs.map(row => row.order), jobs.map((_, index) => index + 1));
  assert.deepEqual(jobs[0], {
    id: "tradeify", kind: "work", organisation: "Tradeify", title: "Design Engineer",
    start: "2026-Q4", end: "present", order: 1,
  });
  assert.equal(jobs[1].id, "armstrong-operations");
  assert.equal(jobs[1].end, "2025-Q4");
  assert.doesNotMatch(values[3].toString(), /Poltical/);
  assert.match(values[1].toString(), /# Feel free to email me directly\./);
  assert.doesNotMatch(values[1].toString(), /form/i);
  for (const [collection, field, rows] of [
    ["experience", "logo", jobs.slice(1)], ["stack", "icon", JSON.parse(values[4]).items],
  ]) {
    for (const row of rows) {
      const path = collection + "/items/" + row.id + "/" + field + ".png";
      assert.equal(row[field], "/src/content/" + path);
      assert.ok((await readFile(join(content, path))).length > 0);
    }
  }
  const settings = JSON.parse(values[5]);
  assert.equal(settings.availability, "Senior Design Engineer @ Tradeify · Open to conversations");
  assert.equal(settings.email, "hi@nickcollins.co");
  for (const { href } of settings.links) {
    const url = new URL(href);
    assert.equal(url.protocol, "https:");
    assert.doesNotMatch(url.host, /calendar|dropbox/i);
  }
});

test("reimporting reviewed nodes produces identical bytes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "page-fixture-"));
  try {
    const named = (ids, text) => ids.map(id => ({ id, text }));
    await mkdir(join(dir, "pages"));
    await mkdir(join(dir, "live"));
    const fixtures = {
      "pages/about": {
        texts: named(["safr4DZBV", "g_qCasG19", "jsRU3XAqj", "cg18EJj__", "aRTg6RvMr", "yGkYlcDWJ"], "Fixture text"),
        instances: [...workIds, ...educationIds].map(id => ({
          id, controls: { sxQGxJBfI: id, WvSCM3kyi: "Role", RjXqHRVUg: "2020 - Today" },
        })),
      },
      "pages/contact": { texts: named(["CyUytV5Ju"], "Contact"), instances: [{ id: "rLFGfisGO", controls: { gnxB9JgXH: "hi@nickcollins.co" } }] },
      "pages/stack": { texts: named(["ZoRfeLAqv"], "Stack"), instances: toolIds.map(id => ({ id, controls: { FLYjCt1Tj: id } })) },
      "live/meta": [{ url: "https://www.nickcollins.co/", title: "Nick Collins", description: "Fixture." }],
    };
    for (const [file, value] of Object.entries(fixtures)) await writeFile(join(dir, file + ".json"), JSON.stringify(value));
    const out = join(dir, "content");
    await importPages(dir, out);
    const before = await snapshot(out);
    await importPages(dir, out);
    assert.deepEqual(await snapshot(out), before);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// Run separately from the existing real-build test so Astro's dev and build caches never race.
if (process.env.PAGES_ROUNDTRIP === "1") test("Keystatic serialises and saves each entry byte-identically", async () => {
  const socket = net.createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const dev = spawn(process.execPath, [astro, "dev", "--host", "127.0.0.1", "--port", String(port)], { cwd: site, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("Astro startup timed out")), 45000);
      let logs = "";
      const collect = chunk => {
        logs += chunk;
        if (logs.includes(origin + "/")) { clearTimeout(timer); resolve(); }
      };
      dev.stdout.on("data", collect);
      dev.stderr.on("data", collect);
      dev.once("exit", () => { clearTimeout(timer); reject(Error(logs)); });
    });
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.routeWebSocket("**", () => {});
    await page.addInitScript(() => {
      navigator.clipboard.write = async items => { window.entryClipboard = items; };
    });
    for (const file of files) {
      const path = file.startsWith("pages/") ? "collection/pages/item/" + file.split("/")[1] : "singleton/" + file.split(".")[0];
      const expected = await readFile(join(content, file), "utf8");
      await page.goto(origin + "/keystatic/" + path);
      await page.getByRole("button", { name: "Copy entry", exact: true }).click();
      const encoded = await page.evaluate(async () => {
        const [item] = window.entryClipboard;
        const html = await (await item.getType("text/html")).text();
        const data = new DOMParser().parseFromString(html, "text/html").querySelector("pre").dataset.keystaticEntry;
        return Object.values(JSON.parse(data).files)[0];
      });
      assert.equal(Buffer.from(encoded, "base64url").toString(), expected, file);
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await page.getByText("Unsaved", { exact: true }).waitFor({ state: "hidden" });
      assert.equal(await readFile(join(content, file), "utf8"), expected);
      console.log("Byte-identical save", file);
    }
  } finally {
    await browser?.close();
    if (dev.exitCode === null && dev.signalCode === null) {
      const exit = once(dev, "exit");
      dev.kill();
      await exit;
    }
  }
});
