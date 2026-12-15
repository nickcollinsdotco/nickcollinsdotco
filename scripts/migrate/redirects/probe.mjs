import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { apex, canonicalHost } from "./build.mjs";
import { fingerprint, resultsFile, summarize } from "./report.mjs";

export async function probe(map, base, env) {
  const results = [];
  const byPath = new Map(map.rows.map(r => [r.path, r]));
  const liveHost = [new URL(canonicalHost).hostname, new URL(apex).hostname].includes(base.hostname);
  const gaps = env === "preview" ? await import("../../../apps/site/src/integrations/reviewed-gaps.mjs") : null;
  const held = gaps?.heldProjectGaps(map) ?? new Map();
  let requested = false;
  async function request(url, method) {
    if (requested) await delay(1000);
    requested = true;
    return fetch(url, { method, redirect: "manual", signal: AbortSignal.timeout(15000) });
  }
  async function check(row, method = "HEAD", query = "") {
    const path = row.path + query;
    const url = new URL(path, base);
    const record = (result, observed) => results.push({ path, method, result, observed });
    if (row.disposition === "pending-nick") return record("open", "Gate A decision");
    if (row.state === "draft" && (liveHost || env !== "preview")) return record("skipped", "Draft path");
    if (row.path === apex && env === "preview") return record("skipped", "Production hostname rule");
    const target = row.disposition === "redirect" ? new URL(row.to, url) : null;
    if (target && !target.search) target.search = url.search;
    const expected = env === "preview" ? row.previewStatus ?? row.status : row.status;
    try {
      const response = await request(url, method);
      const location = response.headers.get("location");
      const dest = location === null ? null : new URL(location, url).href;
      const observed = [response.status, dest].filter(Boolean).join(" ");
      const body = method === "GET" && response.status === 200 ? await response.text() : null;
      if (body === null) await response.body?.cancel();
      if (gaps?.playgroundGap.path === row.path && row.disposition === "keep") {
        const missing = response.status === 404 && dest === null;
        record(missing ? "expected difference" : "fail", observed + " (expected missing page: " +
          gaps.playgroundGap.reason + (missing ? ")" : " Remove the exception if the page now exists.)"));
      } else if (response.status === expected && dest === (target?.href ?? null)) record("pass", observed);
      else {
        const original = row.alias ? byPath.get(row.aliasOf) : row;
        const framerTarget = new URL(original.path + query, base).href;
        const baseline = original.liveStatus === 200 && original.disposition === "redirect" &&
          (row.alias ? response.status === 308 && dest === framerTarget : response.status === 200 && !dest);
        record(env === "framer" && baseline ? "expected difference" : "fail",
          observed + " (expected " + [expected, target?.href].filter(Boolean).join(" ") + ")");
      }
      return body;
    } catch (error) {
      record("fail", error.cause?.message ?? error.message);
    }
  }

  let projects;
  let sitemap;
  for (const row of map.rows) {
    if (row.path === "/projects" && env !== "framer") projects = await check(row, "GET");
    else if (row.path === "/sitemap.xml") sitemap = await check(row, "GET");
    else await check(row);
    if (row.rewriteStatus || row.path === "/404/") await check(row, "GET");
  }
  const card = map.rows.find(r => !r.alias && r.to?.startsWith("/projects#"));
  await check(card, "HEAD", "?ref=x");
  await check({ path: "/invoice/anything", status: 404 });
  for (const path of ["/studio", "/s/anything", "/bakeoff"]) {
    if (env === "production") await check({ path, status: 404 });
    else results.push({ path, result: "skipped", observed: "Production only" });
  }
  const slugs = new Set(map.rows.filter(r => r.to?.startsWith("/projects#")).map(r => r.to.split("#")[1]));
  const ids = new Map();
  if (projects) {
    const markup = projects.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    for (const [tag] of markup.matchAll(/<[a-z][\w:-]*(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
      for (const attr of tag.matchAll(/\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        if (attr[1].toLowerCase() !== "id") continue;
        const id = attr[2] ?? attr[3] ?? attr[4];
        ids.set(id, (ids.get(id) ?? 0) + 1);
      }
    }
  }
  for (const slug of slugs) {
    const path = "/projects#" + slug;
    const count = ids.get(slug) ?? 0;
    const reason = held.get(path);
    if (projects && reason) results.push({ path, result: count ? "fail" : "expected difference",
      observed: count ? "Remove the exception. The anchor now exists (" + count + " matching IDs)." : reason });
    else results.push({ path, result: env === "framer" ? "skipped" : count === 1 ? "pass" : "fail",
      observed: env === "framer" ? "Rebuild only" : count + " matching IDs" });
  }

  const forbidden = new Set(["/404", ...map.rows.filter(r => r.disposition === "redirect").map(r => r.path)]);
  const visited = new Set();
  async function inspectSitemap(path, xml) {
    const locs = Array.from((xml ?? "").matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi), m => new URL(m[1], base));
    if (!locs.length || !/<(?:sitemapindex|urlset)\b/.test(xml)) throw Error("Missing sitemap entries at " + path);
    if (/<sitemapindex\b/.test(xml)) {
      for (const loc of locs) {
        if (![base.origin, canonicalHost].includes(loc.origin) || !/^\/sitemap-[\w-]+\.xml$/.test(loc.pathname) || visited.has(loc.pathname)) throw Error("Invalid sitemap child");
        visited.add(loc.pathname);
        await inspectSitemap(loc.pathname, await check({ path: loc.pathname, status: 200 }, "GET"));
      }
    } else {
      const bad = locs.filter(url => forbidden.has(url.pathname));
      const known = bad.every(url => byPath.get(url.pathname)?.inSitemap);
      results.push({ path: path + " exclusions", result: !bad.length ? "pass" : env === "framer" && known ? "expected difference" : "fail",
        observed: bad.length + " excluded URLs listed" });
    }
  }
  try { await inspectSitemap("/sitemap.xml", sitemap); }
  catch (error) { results.push({ path: "/sitemap.xml contents", result: "fail", observed: error.message }); }

  const run = { base: base.origin, env, mapDigest: fingerprint(map), date: new Date().toISOString(), results };
  const file = resultsFile(env);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(run, null, 2) + "\n");
  console.table(results.filter(r => r.result !== "open"));
  console.log("Open decisions");
  console.table(results.filter(r => r.result === "open"));
  console.log(summarize(results));
  if (results.some(r => r.result === "fail")) process.exitCode = 1;
}
