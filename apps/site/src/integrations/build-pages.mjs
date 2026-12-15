import { createHash } from "node:crypto";
import { parse } from "parse5";
import { canonicalHost } from "./site.mjs";
import { headerLineLimit, headerRuleLimit, parseHeaders } from "./asset-rules.mjs";
import { escapeMarkup, sitemapNamespace, xmlDeclaration } from "./xml.mjs";

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
  if (node.content) yield* elements(node.content);
}

export function inspectPage(html) {
  const scripts = [];
  const ids = new Map();
  let unlisted = false;
  for (const node of elements(parse(html))) {
    const attrs = new Map(node.attrs.map(({ name, value }) => [name, value]));
    if (attrs.has("id")) ids.set(attrs.get("id"), (ids.get(attrs.get("id")) ?? 0) + 1);
    if (node.tagName === "meta" && attrs.get("name")?.toLowerCase() === "robots" &&
        attrs.get("content")?.toLowerCase().split(/[\s,]+/).includes("noindex")) unlisted = true;
    if (node.tagName === "script" && !attrs.has("src")) {
      const code = node.childNodes.map(child => child.value ?? "").join("");
      const digest = createHash("sha256").update(code).digest("base64");
      scripts.push({ id: attrs.get("id"), hash: `'sha256-${digest}'` });
    }
  }
  return { scripts, ids, unlisted };
}

export function buildHeaders(pages, preview) {
  const known = [["theme-choice", "/"], ["nearest-match", "/404"], ["playground-viewer", "/playground"]];
  const allowed = new Map(known.map(([id, path]) => {
    const scripts = pages.get(path)?.scripts.filter(script => script.id === id);
    if (scripts?.length !== 1) throw new Error("Missing or repeated inline script " + id + " on " + path);
    return [id, scripts[0].hash];
  }));
  for (const [path, { scripts }] of pages) {
    const seen = new Set();
    for (const { id, hash } of scripts) {
      if (allowed.get(id) !== hash || seen.has(id) ||
          (id !== "theme-choice" && !known.some(([name, route]) => name === id && route === path))) {
        throw new Error("Inline script is missing from the CSP allowlist on " + path + ": " + (id ?? "(no id)"));
      }
      seen.add(id);
    }
  }

  const videos = [
    "https://framerusercontent.com/assets/5RU4FDVHnS755Tonarq1JiP7wTw.mp4",
    "https://framerusercontent.com/assets/6diaBa1CBzIsm0pLAgRA3Ck.mp4",
    "https://framerusercontent.com/assets/BPGJhNK60SSPTmcBvmdACkadUqE.mp4",
    "https://framerusercontent.com/assets/ZGaahBBbFzJ0UYYyAHSgT2gAVXo.mp4",
  ];
  const policy = [
    "default-src 'none'",
    "script-src 'self' " + [...allowed.values()].join(" "),
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self'",
    "media-src 'self' " + videos.join(" "),
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
  const lines = [
    "/*",
    ...(preview ? ["  X-Robots-Tag: noindex"] : []),
    "  Content-Security-Policy: " + policy,
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  X-Content-Type-Options: nosniff",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
    "/_astro/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "/fonts/*",
    "  Cache-Control: public, max-age=31536000, immutable",
  ];
  const text = lines.join("\n") + "\n";
  if (lines.some(line => line.length > headerLineLimit) || parseHeaders(text).length > headerRuleLimit) {
    throw new Error("Cloudflare _headers limit exceeded");
  }
  return text;
}

export function publicRoutes(pages, map) {
  const excluded = new Set(map.rows.filter(({ disposition }) => disposition !== "keep").map(({ path }) => path));
  return [...pages.keys()].filter(path => path !== "/404" && !excluded.has(path) && !pages.get(path).unlisted).sort();
}

export function sitemaps(routes) {
  const loc = path => "<loc>" + escapeMarkup(new URL(path, canonicalHost).href) + "</loc>";
  const xml = (root, entries) => [
    xmlDeclaration, `<${root} xmlns="${sitemapNamespace}">`, ...entries, `</${root}>`, "",
  ].join("\n");
  const children = new Map([
    ["sitemap-pages.xml", routes.filter(path => !path.startsWith("/projects/"))],
    ["sitemap-projects.xml", routes.filter(path => path.startsWith("/projects/"))],
  ].filter(([, paths]) => paths.length));
  const outputs = new Map([...children].map(([file, paths]) =>
    [file, xml("urlset", paths.map(path => `  <url>${loc(path)}</url>`))]));
  outputs.set("sitemap.xml", xml("sitemapindex", [...children.keys()].map(file => `  <sitemap>${loc("/" + file)}</sitemap>`)));
  return outputs;
}

export function addSuggestions(html, pages, routes, map) {
  const suggestions = new Map(routes.map(path => [path, path]));
  for (const { path, to, disposition, alias } of map.rows) {
    if (disposition !== "redirect" || alias || !path.startsWith("/") || path.endsWith("/")) continue;
    const target = new URL(to, canonicalHost);
    if (target.origin !== canonicalHost) {
      suggestions.set(path, to);
    } else if (suggestions.has(target.pathname)) {
      // The missing anchor remains a probe failure. The 404 suggestion can still link to the public index.
      const fragment = pages.get(target.pathname).ids.has(target.hash.slice(1)) ? target.hash : "";
      suggestions.set(path, target.pathname + target.search + fragment);
    }
  }
  const placeholder = 'data-routes=""';
  if (!html.includes(placeholder)) throw new Error("The 404 suggestion list has no placeholder");
  return html.replace(placeholder, `data-routes="${escapeMarkup(JSON.stringify([...suggestions]))}"`);
}
