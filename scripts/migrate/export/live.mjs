import { setTimeout as delay } from "node:timers/promises";

const origin = "https://www.nickcollins.co";
const entities = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};
const decode = (s) =>
  s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, entity) => {
    if (!entity.startsWith("#")) return entities[entity] ?? whole;
    const n =
      entity[1].toLowerCase() === "x"
        ? parseInt(entity.slice(2), 16)
        : Number(entity.slice(1));
    return n <= 0x10ffff ? String.fromCodePoint(n) : whole;
  });

function metadata(html) {
  const head = html
    .split(/<\/head\s*>/i)[0]
    .replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const title = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const result = {
    title: title === undefined ? null : decode(title),
    description: null,
    canonical: null,
    robots: null,
    og: {},
    twitter: {},
  };
  for (const [tag, type, raw] of head.matchAll(
    /<(meta|link)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi,
  )) {
    const attrs = Object.fromEntries(
      [
        ...raw.matchAll(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g),
      ].map(([, k, d, s, u]) => [k.toLowerCase(), decode(d ?? s ?? u)]),
    );
    if (type.toLowerCase() === "link") {
      if (attrs.rel?.toLowerCase().split(/\s+/).includes("canonical"))
        result.canonical = attrs.href;
      continue;
    }
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (key === "description" || key === "robots") result[key] = attrs.content;
    for (const group of ["og", "twitter"])
      if (key.startsWith(group + ":")) {
        const prev = result[group][key];
        result[group][key] =
          prev === undefined ? attrs.content : [].concat(prev, attrs.content);
      }
  }
  return result;
}

export async function liveData({ pages, collections }) {
  const items = collections.projects.items;
  const drafts = new Set([
    ...pages.filter((p) => p.draft).map((p) => p.path),
    ...items.filter((i) => i.draft).map((i) => "/projects/" + i.slug),
  ]);
  let last = 0;
  async function get(url) {
    const u = new URL(url);
    if (
      u.origin !== origin ||
      drafts.has(decodeURI(u.pathname).replace(/\/$/, ""))
    )
      throw Error("Refusing external or draft live request");
    await delay(Math.max(0, 1000 - (Date.now() - last)));
    last = Date.now();
    return fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; SiteInventory/1.0)" },
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
    });
  }
  const response = await get(origin + "/sitemap.xml");
  if (!response.ok) throw Error("Sitemap HTTP " + response.status);
  const urls = [...(await response.text()).matchAll(/<loc>(.*?)<\/loc>/gs)]
    .map((m) => decode(m[1].trim()))
    .sort();
  if (!urls.length) throw Error("Empty sitemap");
  const meta = [];
  for (const url of [
    ...new Set([
      ...urls,
      ...items
        .filter((i) => !i.draft)
        .map((i) => origin + "/projects/" + i.slug),
    ]),
  ].sort()) {
    if (drafts.has(new URL(url).pathname)) continue;
    const r = await get(url);
    if (r.status === 429 || r.status >= 500)
      throw Error("Live GET " + new URL(url).pathname + " HTTP " + r.status);
    meta.push({ url, status: r.status, ...metadata(await r.text()) });
  }
  const byURL = new Map(meta.map((r) => [r.url, r.status]));
  return {
    meta,
    sitemap: urls.map((url) => ({ url, status: byURL.get(url) ?? null })),
  };
}
