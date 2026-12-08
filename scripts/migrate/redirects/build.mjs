import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { outputRoot } from "../export/common.mjs";
import { render } from "./report.mjs";

export const canonicalHost = "https://www.nickcollins.co";
export const apex = "https://nickcollins.co/";
export const docs = new URL("../../../docs/rebuild/", import.meta.url);
const skilling = "/projects/skilling";
const proposedStatus = 308;
const keep = { disposition: "keep", status: 200, mechanism: "astro-page" };
const redirect = (to, status = proposedStatus) => ({
  disposition: "redirect", status, to, mechanism: "_redirects",
});
const card = ({ path }) => ({
  ...redirect("/projects#" + path.split("/").pop()), needsConfirmation: "gate-a",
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
  { rule: 4, paths: ["/404"], apply: () => ({
    disposition: "gone", status: 404, note: "Exclude from the new sitemap. Serve the 404 page with HTTP 404.",
  }) },
  { rule: 5, paths: ["orbital", "orbital-rule-engine", "orbital-design-system", "skiller-whale"].map(s => "/projects/" + s), apply: () => keep },
  { rule: 5, paths: [skilling + "-onboarding-2.0", skilling + "-trader"], apply: () => redirect(skilling) },
  { rule: 7, paths: [skilling + "-design-system", skilling + "-rebrand"], apply: row => ({
    ...card(row), alternative: { to: skilling },
  }) },
  { rule: 6, kind: "project", state: "live", apply: card },
  { rule: 12, apply: row => ({
    disposition: "unresolved", note: row.path === "/projects/:Projects"
      ? "Framer CMS route template. No concrete project or recorded live status. Review before emitting any rule."
      : "No approved rule covers this inventory entry.",
  }) },
];

const reservations = [
  [skilling, "New case study"],
  ["/labs", "Lab index"], ["/labs/<slug>", "One lab"],
  ["/colophon", "Colophon"], ["/cv.pdf", "Self-hosted CV"],
  ["/rss.xml", "RSS"], ["/sitemap.xml", "Retain the existing sitemap endpoint"],
  ["/.well-known/security.txt", "Security contact"],
  ["/s/*", "Worker only, outside the static build"],
  ["/studio", "Development only, HTTP 404 in production"],
  ["/bakeoff", "Preview only, excluded from production"],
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

function build() {
  const { root, manifest, hash } = inventory();
  const read = file => JSON.parse(readFileSync(join(root, file)));
  if (manifest.sideProjects.some(p => p.stealth && (p.url || p.path))) {
    throw Error("Confidential side-project URL encountered. Stop for review.");
  }
  const projects = new Set(read("collections/projects.json").items.map(p => "/projects/" + p.slug));
  const invoice = new URL(read("redirects.json").find(r => r.from === "/invoice").to).href;
  if (invoice !== "https://invoice.nickcollins.co/") throw Error("Review changed invoice destination");
  const rows = manifest.urls.map(({ path, state, liveStatus, inSitemap, noindex }) => {
    const kind = state === "draft" ? "draft" : state === "redirect" ? "redirect"
      : projects.has(path) ? "project" : ["/404", "/projects/:Projects"].includes(path) ? "system" : "page";
    const row = { path, state, liveStatus, inSitemap, noindex, kind };
    const match = rules.find(r => (!r.paths || r.paths.includes(path)) &&
      (!r.kind || r.kind === kind) && (!r.state || r.state === state));
    return { ...row, ...match.apply(row, { invoice }), rule: match.rule };
  });
  rows.push({ path: apex, state: "redirect", liveStatus: 308, inSitemap: false, noindex: null,
    kind: "redirect", disposition: "redirect", to: canonicalHost + "/", status: 308,
    mechanism: "cloudflare-rule", rule: 1, note: "Match the apex hostname and preserve the request path and query." });
  rows.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const oldPaths = manifest.urls.map(r => r.path);
  const newRoutes = reservations.map(([path, note]) => ({ path, note, collisions: collisions(path, oldPaths) }));
  const map = { generatedFrom: hash, canonicalHost, rows, newRoutes };
  writeFileSync(new URL("redirect-map.json", docs), JSON.stringify(map, null, 2) + "\n");
  writeFileSync(new URL("REDIRECTS.md", docs), render(map));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build();
