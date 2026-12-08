import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  renameSync,
  readdirSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { parseArgs } from "node:util";
import assert from "node:assert/strict";
import { outputRoot, pageFile, mediaLinks, sortedJSON } from "./common.mjs";
import { collect } from "./framer.mjs";
import { liveData } from "./live.mjs";
import { buildManifest, summary } from "./manifest.mjs";

const { values } = parseArgs({ options: { session: { type: "string" } } });
const out = outputRoot();
mkdirSync(out, { recursive: true });
const stage = mkdtempSync(join(out, ".run-"));
const cwd = dirname(out);
function cli(args, input) {
  const win = process.platform === "win32";
  const cmd = win ? process.execPath : "npx";
  const prefix = win
    ? [join(dirname(process.execPath), "node_modules/npm/bin/npx-cli.js")]
    : [];
  return execFileSync(
    cmd,
    [...prefix, "--yes", "@framer/agent@latest", ...args],
    { cwd, input, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  ).trim();
}
const start = Date.now();
try {
  const version = cli(["--version"]);
  const session =
    values.session ??
    cli(["session", "new", "X21agpuwyRuksE803Qlf"]).split(/\s+/).at(-1);
  if (!/^\d+$/.test(session)) throw Error("Unrecognised session ID");
  const snapshot = join(stage, "snapshot.tmp");
  console.log("Reading Framer collections, pages and settings");
  cli(
    ["exec", "-s", session],
    "const snapshotPath=" +
      JSON.stringify(relative(cwd, snapshot)) +
      ";\n" +
      mediaLinks.toString() +
      "\nawait (" +
      collect.toString() +
      ")();",
  );
  const data = JSON.parse(readFileSync(snapshot));
  rmSync(snapshot);
  const deploymentTimes = {};
  for (const [environment, info] of Object.entries(data.site.publish)) {
    if (info) {
      deploymentTimes[environment] = info.deploymentTime;
      delete info.deploymentTime;
    }
  }
  const readEnd = Date.now();
  const labs = data.pages
    .find((p) => p.path === "/")
    .instances.filter((i) => i.componentName === "Labs List");
  assert.equal(labs.length, 6, "Expected six Labs List instances");
  for (const lab of labs.slice(1))
    assert.ok(
      sortedJSON(lab.controls) === sortedJSON(labs[0].controls),
      "Labs List controls differ",
    );
  const { items, ...controls } = labs[0].controls;
  const side = {
    controls,
    items: items.map((i) => ({ ...i, stealth: i.status === "STEALTH" })),
  };
  console.log("Reading live sitemap and HTML");
  const live = await liveData(data);
  const liveEnd = Date.now();
  const files = new Map();
  function add(name, value, count) {
    if (files.has(name)) throw Error("Filename collision: " + name);
    files.set(name, { value, count });
  }
  for (const [key, c] of Object.entries(data.collections))
    add("collections/" + key + ".json", c, c.items.length);
  add("collections/leftovers.json", data.leftovers, data.leftovers.length);
  add("side-projects.json", side, items.length);
  for (const p of data.pages)
    add(pageFile(p), p, p.texts.length + p.instances.length);
  for (const key of ["redirects", "styles", "site"])
    add(
      key + ".json",
      data[key],
      Array.isArray(data[key])
        ? data[key].length
        : Object.keys(data[key]).length,
    );
  for (const [k, v] of Object.entries(live))
    add("live/" + k + ".json", v, v.length);
  const manifest = buildManifest(data, live, side);
  manifest.counts.files = Object.fromEntries(
    [...files].map(([name, { count }]) => [name, count]),
  );
  Object.assign(manifest.counts.files, {
    "manifest.json": 1,
    "run.json": 1,
    "SUMMARY.md": 1,
  });
  add("manifest.json", manifest, 1);
  add("SUMMARY.md", summary(manifest), 1);
  add(
    "run.json",
    {
      timestamp: new Date(start).toISOString(),
      cliVersion: version,
      deploymentTimes,
      sessionId: session,
      durationsMs: {
        framer: readEnd - start,
        live: liveEnd - readEnd,
        total: Date.now() - start,
      },
    },
    1,
  );
  for (const [name, { value }] of files) {
    mkdirSync(dirname(join(stage, name)), { recursive: true });
    writeFileSync(
      join(stage, name),
      typeof value === "string" ? value : sortedJSON(value),
    );
  }
  for (const name of files.keys()) {
    mkdirSync(dirname(join(out, name)), { recursive: true });
    renameSync(join(stage, name), join(out, name));
  }
  // Remove previously exported pages that disappeared or moved between draft and live.
  for (const dir of ["pages", "pages/drafts"])
    for (const e of readdirSync(join(out, dir), { withFileTypes: true })) {
      if (
        e.isFile() &&
        e.name.endsWith(".json") &&
        !files.has(dir + "/" + e.name)
      )
        rmSync(join(out, dir, e.name));
    }
  console.log("Wrote " + files.size + " files to " + out);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
