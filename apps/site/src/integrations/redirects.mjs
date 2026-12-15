import { readFileSync } from "node:fs";
import { canonicalHost } from "./site.mjs";
import { assetResponse, literalPath, redirectLimit, redirectLineLimit, redirectStatuses } from "./asset-rules.mjs";

export const redirectMap = JSON.parse(readFileSync(new URL("../../../../docs/rebuild/redirect-map.json", import.meta.url), "utf8"));
export const missingPath = "/__not-found";
const invoice = "https://invoice.nickcollins.co/";
// The reviewed manifest digest is public. Rechecking the original manifest uses the local completeness command.
const manifestDigest = "d8f87dca74805c6985e86c8a973b7c7ed3a23e9fb749059ca9d7969fa94e432b";

export function buildRedirects(map, { files, pages }, preview) {
  if (map.generatedFrom !== manifestDigest) throw new Error("Redirect map manifest digest changed");
  if (map.canonicalHost !== canonicalHost) throw new Error("Redirect map canonical host changed");
  if (!map.newRoutes.some(({ path, served }) => path === missingPath && served === false) ||
      [...files.keys()].some(path => path === missingPath || path.startsWith(missingPath + "/") ||
        path === missingPath + ".html")) {
    throw new Error("Reserved 404 fallback must be absent: " + missingPath);
  }

  const allRows = new Map(map.rows.map(row => [row.path, row]));
  if (allRows.size !== map.rows.length) throw new Error("Duplicate redirect map source");
  const rows = map.rows.filter(row => row.mechanism === "_redirects");
  if (rows.length > redirectLimit) throw new Error("Too many static _redirects rules");
  const rules = new Map();

  for (const row of rows) {
    const { path, to } = row;
    const status = row.rewriteStatus ?? (preview ? row.previewStatus ?? row.status : row.status);
    if (!literalPath.test(path) || new URL(path, canonicalHost).pathname !== path ||
        typeof to !== "string" || /\s/.test(to) || !redirectStatuses.has(status)) {
      throw new Error("Unsupported _redirects row: " + path);
    }
    if (files.has(path) || pages.has(path)) {
      const intentional = (path === "/portfolio" && row.rule === 3 && to === "/projects") ||
        (["/404", "/404.html"].includes(path) && status === 200 && to === missingPath);
      if (!intentional) throw new Error("Redirect source is also a built asset: " + path);
    }
    const line = `${path} ${to} ${status}`;
    if (line.length > redirectLineLimit) throw new Error("_redirects line limit exceeded: " + path);
    rules.set(path, { to, status, line });
  }

  for (const [path, { to, status }] of rules) {
    const destination = new URL(to, canonicalHost);
    if (status === 200) {
      if (to !== missingPath || !["/404", "/404.html"].includes(path)) {
        throw new Error("Unexpected _redirects rewrite: " + path);
      }
      continue;
    }
    if (destination.origin !== canonicalHost) {
      if (to !== invoice || !["/invoice", "/invoice/"].includes(path)) {
        throw new Error("External redirect destination is unapproved: " + path + " → " + to);
      }
      continue;
    }
    const target = destination.pathname;
    if (!literalPath.test(to.split(/[?#]/, 1)[0])) throw new Error("Expected a relative destination: " + to);
    const next = rules.get(target);
    if ((next && next.status !== 200) || (!next && assetResponse(target, files).location)) {
      throw new Error("Redirect chain: " + path + " → " + to);
    }
    if (path === "/404/" && target === "/404" && next?.to === missingPath) continue;
    const kept = allRows.get(target)?.disposition === "keep";
    if (!pages.has(target) && !files.has(target) && !kept) {
      throw new Error("Redirect destination is missing: " + path + " → " + to);
    }
  }

  // Exact paths only, sorted for a stable diff. Each alias goes directly to the destination.
  return [...rules].sort(([a], [b]) => a < b ? -1 : Number(a > b))
    .map(([, rule]) => rule.line).join("\n") + "\n";
}
