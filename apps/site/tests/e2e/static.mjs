// Checks that need only the built files and the content sources: links and indexing.
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { load } from "js-yaml";
import { parse } from "parse5";
import { normalisePath, pageRoute } from "../../scripts/budgets.mjs";

const forbidden = /^\/(?:keystatic|studio|bakeoff|s)(?:\/|$)/i;
const bookingOrSharing = [
  "calendly.com", "cal.com", "calendar.google.com", "calendar.app.google", "savvycal.com", "zcal.co",
  "tidycal.com", "meetings.hubspot.com", "doodle.com", "outlook.office365.com",
  "dropbox.com", "dropboxusercontent.com", "drive.google.com", "docs.google.com", "wetransfer.com", "we.tl",
  "onedrive.live.com", "1drv.ms", "sharepoint.com", "box.com", "mega.nz", "icloud.com",
];

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
  if (node.content) yield* elements(node.content);
}

export async function parsePage(file) {
  const nodes = [...elements(parse(await readFile(file, "utf8")))].map((node) => ({
    tag: node.tagName,
    attrs: new Map(node.attrs.map(({ name, value }) => [name, value])),
  }));
  const ids = new Set(nodes.flatMap(({ tag, attrs }) =>
    [attrs.get("id"), tag === "a" ? attrs.get("name") : undefined].filter(Boolean)));
  const noindex = nodes.some(({ tag, attrs }) =>
    tag === "meta" && attrs.get("name")?.toLowerCase() === "robots" && /noindex/i.test(attrs.get("content") ?? ""));
  return { nodes, ids, noindex };
}

function references({ tag, attrs }) {
  const found = ["href", "src", "poster", "action", "data"]
    .filter((name) => attrs.has(name) && (name !== "data" || tag === "object"))
    .map((name) => [name, attrs.get(name)]);
  for (const name of ["srcset", "imagesrcset"]) {
    for (const candidate of attrs.get(name)?.split(",") ?? []) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url) found.push([name, url]);
    }
  }
  const property = attrs.get("property") ?? attrs.get("name") ?? "";
  if (tag === "meta" && /^(?:og:(?:url|image|video)|twitter:image)$/.test(property)) {
    found.push(["content", attrs.get("content") ?? ""]);
  }
  return found;
}

/** Route patterns from the redirect map, e.g. "/labs/<slug>". */
function pattern(path) {
  return new RegExp("^" + path.split(/<[^>]+>|\*/).map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join("[^/]+") + "$");
}

export function checkLinks({ record, parsed, files, pages, redirectMap }) {
  const origin = redirectMap.canonicalHost;
  const hosts = new Set([new URL(origin).hostname, new URL(origin).hostname.replace(/^www\./, "")]);
  const redirects = new Map(redirectMap.rows.filter((row) => row.to && row.disposition === "redirect")
    .map((row) => [row.path, row.to]));
  // Paths the host serves that this build may not contain yet.
  const served = [
    ...redirectMap.newRoutes.filter((route) => route.served),
    ...redirectMap.rows.filter((row) => row.mechanism === "static-file" && row.status === 200),
  ].map((route) => pattern(route.path));
  const external = new Set();

  for (const [route, page] of parsed) {
    const { expect } = record.on(route);
    for (const node of page.nodes) {
      for (const [name, value] of references(node)) {
        const selector = node.tag + "[" + name + "=" + JSON.stringify(value.slice(0, 200)) + "]";
        let url;
        try {
          url = new URL(value, new URL(route, origin));
        } catch {
          expect("links:invalid-url", false, selector);
          continue;
        }
        // Inline data is fine as a resource (an image, an inline icon), never as a link.
        if (url.protocol === "data:" && (name !== "href" || node.tag === "link")) continue;
        if (node.attrs.get("target") === "_blank") {
          expect("links:noopener", /\bno(?:opener|referrer)\b/i.test(node.attrs.get("rel") ?? ""), selector,
            'target="_blank" needs rel="noopener"');
        }

        if (!hosts.has(url.hostname)) {
          if (url.protocol === "mailto:") {
            expect("links:mailto", /^[^\s@,]+@[^\s@,]+\.[a-z]{2,}$/i.test(decodeURIComponent(url.pathname)), selector);
          } else if (expect("links:external-scheme", url.protocol === "https:", selector, "https or mailto only")) {
            expect("links:external-syntax", url.hostname.includes(".") && !url.username && !/\s/.test(value), selector);
            expect("links:booking-or-file-host",
              !bookingOrSharing.some((host) => url.hostname === host || url.hostname.endsWith("." + host)), selector);
          }
          external.add(url.href);
          continue;
        }

        let path;
        try {
          path = normalisePath(url.pathname);
        } catch {
          expect("links:invalid-url", false, selector);
          continue;
        }
        expect("links:apex-or-insecure", url.origin === origin, selector, "use a relative URL");
        if (!expect("links:forbidden-path", !forbidden.test(path), selector)) continue;
        const slashless = path === "/" || !path.endsWith("/");
        if (!expect("links:trailing-slash", slashless, selector)) continue;
        // The canonical link has its own smoke assertion.
        if (node.attrs.get("rel") === "canonical") continue;
        if (!expect("links:html-extension", !path.endsWith(".html"), selector)) continue;
        if (!expect("links:redirect-source", !redirects.has(path), selector, "link to " + redirects.get(path))) continue;

        const target = pages.has(path) ? path : undefined;
        const exists = target !== undefined || files.has(path);
        if (!expect("links:missing-target", exists || served.some((route) => route.test(path)), selector)) continue;
        const fragment = url.hash.slice(1);
        if (target === undefined || !fragment || fragment === "top" || fragment.startsWith(":~:")) continue;
        let id = fragment;
        try {
          id = decodeURIComponent(fragment);
        } catch {
          // Compare the raw fragment, as browsers do.
        }
        expect("links:missing-fragment", parsed.get(target).ids.has(id), selector, "no such id on " + target);
      }
    }
  }
  return [...external].sort();
}

/** Every `<collection>/<slug>/index.mdx` with a `visibility`, mapped to the route it would build. */
export async function readContent(directory) {
  const entries = [];
  for (const collection of await readdir(directory, { withFileTypes: true })) {
    if (!collection.isDirectory()) continue;
    for (const slug of await readdir(join(directory, collection.name), { withFileTypes: true })) {
      if (!slug.isDirectory()) continue;
      const source = await readFile(join(directory, collection.name, slug.name, "index.mdx"), "utf8").catch((error) => {
        if (error.code === "ENOENT") return "";
        throw error;
      });
      const data = load(source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "") ?? {};
      if (!data.visibility) continue;
      entries.push({
        slug: slug.name,
        route: pageRoute("/" + collection.name + "/" + slug.name),
        visibility: data.visibility,
        card: data.kind === "card",
      });
    }
  }
  return entries;
}

export async function checkIndexing({ record, parsed, files, content, origin }) {
  const details = new Set(content.map((entry) => entry.route));
  // Anything that is not itself a content entry's page counts as a list page.
  const lists = [...parsed].filter(([route]) => !details.has(route));
  const targets = (route, node) => {
    if (node.tag !== "a" && node.tag !== "area") return undefined;
    try {
      const url = new URL(node.attrs.get("href"), new URL(route, origin));
      return url.origin === origin ? pageRoute(url.pathname) : undefined;
    } catch {
      return undefined;
    }
  };
  const feeds = await Promise.all([...files].filter(([path]) => /^\/(?:sitemap[^/]*|rss)\.xml$/.test(path))
    .map(async ([path, file]) => [path, await readFile(file, "utf8")]));

  const hidden = new Set(content.filter((entry) => entry.visibility === "unlisted").map((entry) => entry.route));
  for (const [route, page] of parsed) if (page.noindex && route !== "/404") hidden.add(route);

  for (const entry of content) {
    const { expect } = record.on(entry.route);
    if (entry.visibility === "delisted") {
      expect("indexing:delisted-built", !parsed.has(entry.route));
    } else if (entry.visibility === "unlisted" && parsed.has(entry.route)) {
      expect("indexing:unlisted-noindex", parsed.get(entry.route).noindex);
    }
    if (entry.visibility === "public" || !entry.card) continue;
    // A card has no page: it shows up as an anchor in a list.
    for (const [route, page] of lists) {
      record.on(route).expect("indexing:hidden-card-listed", !page.ids.has(entry.slug), "#" + entry.slug);
    }
  }

  for (const [route, page] of lists) {
    const { expect } = record.on(route);
    const linked = new Set(page.nodes.map((node) => targets(route, node)));
    for (const target of hidden) {
      if (target !== route) expect("indexing:unlisted-linked", !linked.has(target), 'a[href="' + target + '"]');
    }
  }

  for (const [path, xml] of feeds) {
    for (const route of [...hidden, ...content.filter((e) => e.visibility === "delisted").map((e) => e.route)]) {
      const listed = new RegExp(RegExp.escape(origin + route) + "(?![\\w.-])").test(xml);
      record.on(route).expect("indexing:unlisted-in-feed", !listed, path);
    }
  }
}
