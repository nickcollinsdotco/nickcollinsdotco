import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apex, canonicalHost, collisions, docs, inventory, missing, needsAlias, templatePath } from "./build.mjs";
import { probe } from "./probe.mjs";

const map = JSON.parse(readFileSync(new URL("redirect-map.json", docs)));
const { manifest, hash } = inventory();

function completeness(candidate) {
  assert.equal(candidate.generatedFrom, hash, "Manifest digest changed");
  assert.deepEqual(candidate.templates.map(t => t.path), [templatePath]);
  const rows = new Map(candidate.rows.map(r => [r.path, r]));
  assert.equal(rows.size, candidate.rows.length, "Duplicate row");
  const expected = new Set([apex, "/404/", "/404.html", "/robots.txt", "/sitemap.xml"]);
  for (const entry of manifest.urls) {
    if (entry.path === templatePath) continue;
    expected.add(entry.path);
    const row = rows.get(entry.path);
    assert.ok(row, "Missing " + entry.path);
    for (const field of ["state", "liveStatus", "inSitemap", "noindex"]) {
      assert.equal(row[field], entry[field], entry.path + " " + field);
    }
  }
  for (const row of rows.values()) {
    if (row.alias || row.kind !== "project") continue;
    if (["/projects/orbital", "/projects/orbital-design-system", "/projects/orbital-rule-engine", "/projects/skiller-whale"].includes(row.path)) {
      assert.equal(row.disposition, "keep");
      continue;
    }
    if (row.path === "/projects/tradeify") {
      assert.equal(row.disposition, "gone");
      continue;
    }
    assert.equal(row.disposition, "redirect");
    const slug = row.path.slice("/projects/".length);
    const destination = {
      instaslots: "/projects",
      "orbital-copy": "/projects/orbital",
      "orbital-long": "/projects/orbital",
      "skilling-trader": "/projects/skilling",
      "skilling-onboarding-2.0": "/projects/skilling",
    }[slug] ?? "/projects#" + slug;
    assert.equal(row.to, destination, row.path);
  }
  const reservations = candidate.newRoutes;
  assert.ok(reservations.some(r => r.path === missing && r.served === false), "Missing fallback reservation");
  for (const route of reservations) {
    const others = reservations.filter(r => r !== route).map(r => r.path);
    assert.ok(!collisions(route.path, [...rows.keys(), ...others]).length && !route.collisions.length, "Route collision " + route.path);
  }
  for (const path of [...expected]) {
    const row = rows.get(path);
    assert.ok(row && !row.alias, "Missing base row " + path);
    if (!needsAlias(row)) continue;
    expected.add(path + "/");
    const alias = rows.get(path + "/");
    assert.ok(alias?.alias === true && alias.aliasOf === path && alias.disposition === "redirect", "Missing alias " + path);
    assert.equal(alias.to, row.to ?? path);
    assert.equal(alias.status, row.to ? row.status : 308);
  }
  assert.deepEqual(new Set(rows.keys()), expected);
  for (const path of ["/404", "/404.html", "/404/"]) {
    const row = rows.get(path);
    assert.equal(row.verify, "preview");
    assert.equal(row.disposition, path === "/404/" ? "redirect" : "gone");
  }
  for (const r of rows.values()) {
    switch (r.disposition) {
      case "redirect": {
        assert.ok(r.to && r.status === 308 && r.mechanism === (r.path === apex ? "cloudflare-rule" : "_redirects"), "Incomplete redirect " + r.path);
        const { to } = r;
        const url = new URL(to, canonicalHost);
        if (url.origin !== canonicalHost) {
          assert.ok(["/invoice", "/invoice/"].includes(r.path) && url.href === "https://invoice.nickcollins.co/");
        } else if (r.path === "/404/") {
          assert.equal(to, "/404");
        } else {
          assert.ok(rows.get(url.pathname)?.disposition === "keep" ||
            reservations.some(route => route.path === url.pathname && route.served === true), "Invalid destination " + to);
        }
        break;
      }
      case "keep":
        assert.ok(r.mechanism && r.status === 200, "Incomplete keep " + r.path);
        break;
      case "gone":
        if (r.path === "/projects/tradeify") {
          assert.ok(r.status === 404 && !r.to && !r.mechanism && !r.rewriteStatus, "Expected ordinary 404");
          break;
        }
        assert.ok(r.status === 404 && r.to === missing && r.rewriteStatus === 200 && r.mechanism === "_redirects", "Invalid fallback");
        break;
      case "never-public":
        assert.ok(r.status === 404 && r.state === "draft", "Invalid draft");
        break;
      default: throw Error("Unknown disposition at " + r.path);
    }
  }
}

function selfTest() {
  const cases = [
    ["missing slash alias", m => m.rows.splice(m.rows.findIndex(r => r.alias), 1)],
    ["wrong card fragment", m => { m.rows.find(r => r.to?.startsWith("/projects#")).to = "/projects#wrong"; }],
    ["temporary move", (m, r) => { r.status = 307; }],
    ["gone path rewritten", m => { m.rows.find(r => r.path === "/projects/tradeify").to = missing; }],
    ["missing destination", (m, r) => delete r.to],
    ["unserved destination", (m, r) => { r.to = "/studio"; }],
    ["missing status", (m, r) => delete r.status],
    ["manifest state mismatch", (m, r) => { r.state = "hidden"; }],
    ["duplicate reservation", m => m.newRoutes.push({ ...m.newRoutes[0] })],
    ["missing row", m => m.rows.splice(0, 1)],
    ["redirect chain", (m, r) => { r.to = "/invoice"; }],
    ["route collision", m => { m.newRoutes[0].path = "/about"; }],
  ];
  for (const [label, mutate] of cases) {
    const copy = structuredClone(map);
    const row = copy.rows.find(r => r.path === "/portfolio");
    mutate(copy, row);
    // Keep the slash alias consistent so the destination checks are exercised.
    if (row.to) copy.rows.find(r => r.aliasOf === row.path).to = row.to;
    assert.throws(() => completeness(copy), undefined, label);
    console.log("Rejected " + label);
  }
}

const [mode, base, flag, env, ...extra] = process.argv.slice(2);
completeness(map);
if (mode === "--completeness" && !base) console.log("Manifest, rows, aliases, destinations and reservations pass.");
else if (mode === "--self-test" && !base) selfTest();
else if (mode === "--base" && base && flag === "--env" && ["framer", "preview", "production"].includes(env) && !extra.length) await probe(map, new URL(base), env);
else throw Error("Use --completeness, --self-test or --base <url> --env framer|preview|production");
