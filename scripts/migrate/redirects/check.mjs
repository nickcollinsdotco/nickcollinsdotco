import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { apex, canonicalHost, collisions, docs, inventory } from "./build.mjs";

const map = JSON.parse(readFileSync(new URL("redirect-map.json", docs)));

function completeness() {
  const { manifest, hash } = inventory();
  const oldPaths = manifest.urls.map(r => r.path);
  const expected = new Set([...oldPaths, apex]);
  const seen = new Set();
  const errors = [];
  if (hash !== map.generatedFrom) errors.push("Manifest digest changed");
  for (const r of map.rows) {
    if (!expected.has(r.path) || seen.has(r.path)) errors.push("Unexpected or duplicate: " + r.path);
    seen.add(r.path);
    for (const to of [r.to, r.alternative?.to].filter(Boolean)) {
      const url = new URL(to, canonicalHost);
      if (url.origin !== canonicalHost) continue;
      const dest = map.rows.find(row => row.path === url.pathname);
      if (!(dest?.disposition === "keep" || (!dest && map.newRoutes.some(route => route.path === url.pathname)))) {
        errors.push(`Invalid destination: ${r.path} → ${to}`);
      }
    }
  }
  for (const path of expected) if (!seen.has(path)) errors.push("Missing: " + path);
  for (const r of map.newRoutes) {
    if (collisions(r.path, oldPaths).length || r.collisions.length) errors.push("Route collision: " + r.path);
  }
  if (errors.length) throw Error(errors.join("\n"));
  console.log(`${oldPaths.length} inventory entries + apex = ${seen.size} rows. Targets and ${map.newRoutes.length} reservations pass.`);
}

async function probe(base) {
  const production = [new URL(canonicalHost).hostname, new URL(apex).hostname].includes(base.hostname);
  const results = [];
  let requested = false;
  for (const r of map.rows) {
    const url = new URL(r.path, base);
    if ((production && r.state === "draft") || (!production && r.path === apex)) {
      results.push({ path: r.path, result: "SKIP", observed: production ? "Framer draft" : "Production hostname rule" });
      continue;
    }
    if (requested) await delay(1000);
    requested = true;
    try {
      const response = await fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(15000) });
      const location = response.headers.get("location");
      const actual = location === null ? null : new URL(location, url).href;
      const expected = r.to ? new URL(r.to, url).href : null;
      const result = !r.status ? "OPEN" : response.status === r.status && actual === expected ? "PASS" : "FAIL";
      results.push({ path: r.path, result, observed: [response.status, location].filter(Boolean).join(" "),
        expected: [r.status, r.to].filter(Boolean).join(" ") });
    } catch (error) {
      results.push({ path: r.path, result: "FAIL", observed: error.cause?.message ?? error.message });
    }
  }
  console.table(results);
  if (results.some(r => r.result === "FAIL")) process.exitCode = 1;
}

const [mode, base, ...extra] = process.argv.slice(2);
if (mode === "--completeness" && !base) completeness();
else if (mode === "--base" && base && !extra.length) await probe(new URL(base));
else throw Error("Use --completeness or --base <url>");
