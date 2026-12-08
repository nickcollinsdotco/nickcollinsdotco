import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { outputRoot } from "../export/common.mjs";
import { render } from "./report.mjs";

export const canonicalHost = "https://www.nickcollins.co";
export const apex = "https://nickcollins.co/";
export const docs = new URL("../../../docs/rebuild/", import.meta.url);
export const missing = "/__not-found";
export const templatePath = "/projects/:Projects";
export const settings = {
  cloudflare: { html_handling: "drop-trailing-slash", not_found_handling: "404-page" },
  astro: { trailingSlash: "never", build: { format: "file" } },
};
const fallback = { disposition: "gone", mechanism: "_redirects", to: missing,
  rewriteStatus: 200, status: 404, verify: "preview" };
const skilling = "/projects/skilling";
const proposedStatus = 308;
const keep = { disposition: "keep", status: 200, mechanism: "astro-page" };
const redirect = (to, status = proposedStatus) => ({
  disposition: "redirect", status, to, mechanism: "_redirects",
});
const card = ({ path }) => ({
  ...redirect("/projects#" + path.split("/").pop()), needsConfirmation: "gate-a", previewStatus: 307,
});

// First match wins. Only identified CMS projects qualify for the card default.
const rules = [
  { rule: 8, state: "hidden", apply: (row) => ({
    disposition: "pending-nick", needsConfirmation: "gate-a",
    note: `Framer returns ${row.liveStatus}, noindex=${row.noindex}. Nick decides visibility and the old URL's fate.`,
  }) },
  { rule: 9, state: "draft", apply: () => ({ disposition: "never-public", status: 404 }) },
  { rule: 2, paths: ["/", "/projects", "/about", "/playground", "/contact", "/stack"], apply: () => keep },
  { rule: 3, paths: ["/portfolio"], apply: () => redirect("/projects") },
  { rule: 3, paths: ["/invoice"], apply: (_, context) => redirect(context.invoice, 308) },
  { rule: 4, paths: ["/404"], apply: () => fallback },
  { rule: 5, paths: ["orbital", "orbital-rule-engine", "orbital-design-system", "skiller-whale"].map(s => "/projects/" + s), apply: () => keep },
  { rule: 5, paths: [skilling + "-onboarding-2.0", skilling + "-trader"], apply: () => redirect(skilling) },
  { rule: 7, paths: [skilling + "-design-system", skilling + "-rebrand"], apply: row => ({
    ...card(row), alternative: { to: skilling },
  }) },
  { rule: 6, kind: "project", state: "live", apply: card },
];

const reservations = [
  [skilling, "New case study"],
  ["/labs", "Lab index"], ["/labs/<slug>", "One lab"],
  ["/colophon", "Colophon"], ["/cv.pdf", "Self-hosted CV"],
  ["/rss.xml", "RSS"],
  ["/.well-known/security.txt", "Security contact"],
  [missing, "Reserved fallback target, must never exist in the build", false],
  ["/s/*", "Worker only, outside the static build", false],
  ["/studio", "Development only, HTTP 404 in production", false],
  ["/bakeoff", "Preview only, excluded from production", false],
];

export function collisions(path, oldPaths) {
  if (path.endsWith("/*")) return oldPaths.filter(p => p.startsWith(path.slice(0, -1)));
  if (path.endsWith("/<slug>")) {
    const prefix = path.slice(0, -6);
    return oldPaths.filter(p => p.startsWith(prefix) && /^[^/]+$/.test(p.slice(prefix.length)));
  }
  return oldPaths.filter(p => p === path);
}

export function inventory() {
  const root = outputRoot();
  const bytes = readFileSync(join(root, "manifest.json"));
  return { root, manifest: JSON.parse(bytes), hash: createHash("sha256").update(bytes).digest("hex") };
}

export function needsAlias(row) {
  return row.path.startsWith("/") && !row.path.endsWith("/") && (row.disposition === "redirect" ||
    (row.disposition === "keep" && row.kind !== "system"));
}

function build() {
  const { root, manifest, hash } = inventory();
  const read = file => JSON.parse(readFileSync(join(root, file)));
  if (manifest.sideProjects.some(p => p.stealth && (p.url || p.path))) {
    throw Error("Confidential side-project URL encountered. Stop for review.");
  }
  const projects = new Set(read("collections/projects.json").items.map(p => "/projects/" + p.slug));
  const invoice = new URL(read("redirects.json").find(r => r.from === "/invoice").to).href;
  if (invoice !== "https://invoice.nickcollins.co/") throw Error("Review changed invoice destination");
  const templates = manifest.urls.filter(r => r.path === templatePath).map(({ path }) => ({ path, note: "Framer CMS route template, with no concrete project or recorded live status." }));
  const rows = manifest.urls.filter(r => r.path !== templatePath).map(({ path, state, liveStatus, inSitemap, noindex }) => {
    const kind = state === "draft" ? "draft" : state === "redirect" ? "redirect"
      : projects.has(path) ? "project" : path === "/404" ? "system" : "page";
    const row = { path, state, liveStatus, inSitemap, noindex, kind };
    const match = rules.find(r => (!r.paths || r.paths.includes(path)) &&
      (!r.kind || r.kind === kind) && (!r.state || r.state === state));
    if (!match) throw Error("No disposition for " + path);
    return { ...row, ...match.apply(row, { invoice }), rule: match.rule };
  });
  rows.push({ path: apex, state: "redirect", liveStatus: 308, inSitemap: false, noindex: null,
    kind: "redirect", disposition: "redirect", to: canonicalHost + "/", status: 308,
    mechanism: "cloudflare-rule", rule: 1, note: "Match the apex hostname and preserve the request path and query." });
  rows.push(
    { path: "/404.html", kind: "system", ...fallback },
    { path: "/404/", kind: "system", ...redirect("/404"), verify: "preview" },
    { path: "/robots.txt", kind: "system", ...keep, mechanism: "static-file",
      note: "Production advertises https://www.nickcollins.co/sitemap.xml. Non-production hosts disallow everything." },
    { path: "/sitemap.xml", kind: "system", ...keep, mechanism: "static-file",
      note: "Publish the generated sitemap index here and keep its referenced child files. Exclude /404, unlisted and delisted entries, and redirect sources." },
  );
  for (const r of rows.filter(needsAlias)) {
    const alias = { path: r.path + "/", kind: r.kind, alias: true, aliasOf: r.path,
      ...redirect(r.to ?? r.path, r.to ? r.status : 308) };
    if (r.needsConfirmation) Object.assign(alias, { needsConfirmation: r.needsConfirmation, previewStatus: r.previewStatus });
    rows.push(alias);
  }
  rows.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const oldPaths = rows.map(r => r.path);
  const newRoutes = reservations.map(([path, note, served = true]) => ({ path, note, served, collisions: collisions(path, oldPaths) }));
  const map = { generatedFrom: hash, canonicalHost, settings, templates, rows, newRoutes };
  const eol = process.platform === "win32" ? "\r\n" : "\n";
  writeFileSync(new URL("redirect-map.json", docs), (JSON.stringify(map, null, 2) + "\n").replaceAll("\n", eol));
  writeFileSync(new URL("REDIRECTS.md", docs), render(map).replaceAll("\n", eol));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build();
