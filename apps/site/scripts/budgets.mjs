import { appendFile, lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { init, parse as parseImports } from "es-module-lexer";
import { minimatch } from "minimatch";
import { parse as parseHtml } from "parse5";

export const config = JSON.parse(await readFile(new URL("../budgets.json", import.meta.url), "utf8"));
export const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const reportDir = new URL("../dist-report/", import.meta.url);
const reserved = /^\/(s|keystatic|studio|bakeoff)(?:\/|\.html$|$)/i;
const effects = /^\/fx(?:\/|$)/;
const dialkit = /^\/fx\/vendor\/dialkit(?:\/|$)/;
const jsType = /^(?:(?:application|text)\/(?:x-)?(?:java|ecma)script|text\/(?:javascript1\.[0-5]|jscript|livescript))$/i;

export function normalisePath(path) {
  return path.split("/").map((part) => {
    const decoded = decodeURIComponent(part);
    if (/[\\/\0]/.test(decoded)) throw new Error("Encoded path separator or null byte");
    return encodeURIComponent(decoded);
  }).join("/");
}

export function pageRoute(path) {
  return path.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/(.)\/$/, "$1");
}

export function routeClass(route, { routes } = config) {
  return routes.find(({ globs }) => globs.some((glob) => minimatch(route, glob, { dot: true })));
}

export async function readBuild(directory) {
  if (!(await lstat(directory)).isDirectory()) throw new Error("Expected a dist directory");
  const files = new Map();
  const pages = new Map();
  const errors = new Set();
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });

  for (const entry of entries.sort((a, b) => {
    const left = join(a.parentPath, a.name);
    const right = join(b.parentPath, b.name);
    return left < right ? -1 : Number(left > right);
  })) {
    const file = join(entry.parentPath, entry.name);
    const path = "/" + relative(directory, file).replaceAll("\\", "/");
    const blocked = path.match(reserved);
    if (blocked) {
      errors.add("Forbidden build path under /" + blocked[1].toLowerCase());
      continue;
    }
    if (entry.isDirectory()) continue;
    const url = path.split("/").map(encodeURIComponent).join("/");
    if (!entry.isFile()) {
      errors.add("Build contains a non-regular file at " + url);
      continue;
    }
    files.set(url, file);
    if (!url.endsWith(".html")) continue;
    const route = pageRoute(url);
    if (pages.has(route)) errors.add("More than one HTML file maps to " + route);
    pages.set(route, url);
  }
  if (pages.size === 0) errors.add("No HTML pages found in dist");
  return { files, pages, errors: [...errors] };
}

function compressed(content) {
  return {
    brotliBytes: brotliCompressSync(content, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
    }).length,
    gzipBytes: gzipSync(content, { level: 9 }).length,
  };
}

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
  if (node.content) yield* elements(node.content);
}

function elementLocation(node) {
  const { startLine, startCol } = node.sourceCodeLocation;
  return "<" + node.tagName + "> at " + startLine + ":" + startCol;
}

function isScriptType(type) {
  return !type || type === "module" || jsType.test(type);
}

function resolveUrl(reference, base) {
  const url = new URL(reference, base);
  url.pathname = normalisePath(url.pathname);
  url.hash = "";
  return url;
}

function htmlReferences(html, pageUrl, addScript, addInline, errors, allowHero = false) {
  for (const node of elements(parseHtml(html, { sourceCodeLocationInfo: true }))) {
    if (!node.sourceCodeLocation) continue;
    const attrs = new Map(node.attrs.map(({ name, value }) => [name, value]));
    const tag = node.tagName;
    const location = elementLocation(node);

    for (const [name, value] of attrs) {
      if (["src", "href", "component-url", "renderer-url"].includes(name) && value.trim()) {
        let url;
        try {
          url = resolveUrl(value, pageUrl);
        } catch {
          // Script requests get a URL error when resolved below.
        }
        if (url?.origin === pageUrl.origin && dialkit.test(url.pathname)) {
          errors.push(location + " references DialKit directly. Load it after the tune check");
        }
      }
      if (name.startsWith("on") && value.trim()) addInline(location + " " + name, value);
    }

    if (tag === "img" && !attrs.has("alt")) errors.push(location + " requires alt");
    if (tag === "video") {
      if (attrs.has("autoplay")) errors.push(location + " must omit autoplay");
      if (!attrs.get("poster")?.trim()) errors.push(location + " requires a poster");
      if (attrs.get("preload")?.toLowerCase() !== "none") errors.push(location + ' requires preload="none"');
    }
    if (tag === "base" && attrs.has("href")) errors.push(location + " cannot set a base URL");
    if (tag === "iframe" && attrs.has("srcdoc")) {
      htmlReferences(attrs.get("srcdoc"), pageUrl, addScript, (label, code, module) => {
        addInline(location + " srcdoc " + label, code, module);
      }, errors);
    }

    if (tag === "script") {
      const type = attrs.get("type")?.trim().toLowerCase();
      if (type === "importmap" || type === "speculationrules") {
        errors.push(location + " uses unsupported script type " + type);
      }
      if (!isScriptType(type)) continue;
      const source = attrs.get("src") ?? attrs.get("href");
      if (allowHero && attrs.size === 2 && attrs.has("defer") && attrs.get("src") === "/fx/bg-fx.js") {
        // Only the first classic home script may initialise the lens after interaction or 5s.
        allowHero = false;
        addScript(source, location, pageUrl, false, true);
      } else if (source !== undefined) addScript(source, location, pageUrl, type === "module");
      else {
        const { startTag, endTag } = node.sourceCodeLocation;
        const source = html.slice(startTag.endOffset, endTag?.startOffset);
        if (source.includes("/fx/vendor/dialkit/")) {
          errors.push(location + " references DialKit directly. Load it after the tune check");
        }
        addInline("inline script " + location, source, type === "module");
      }
    }

    if (tag === "link" && attrs.has("href")) {
      const rel = (attrs.get("rel") ?? "").toLowerCase().split(/\s+/);
      const as = attrs.get("as")?.toLowerCase();
      const href = attrs.get("href");
      const scriptHint = as === "script" || as === "worker" || /\.m?js(?:[?#]|$)/i.test(href);
      if (rel.includes("modulepreload")) addScript(href, location + " modulepreload", pageUrl, true);
      else if (rel.some((name) => name === "preload" || name === "prefetch")) {
        if (scriptHint) addScript(href, location + " " + rel.join(" "), pageUrl, true);
        else {
          try {
            const url = resolveUrl(href, pageUrl);
            const fallback = pageUrl.pathname === "/" && as === "image" && rel.includes("preload") &&
              ["/fx/bg-portrait.webp", "/fx/bg-2560.webp"].includes(href);
            if (!fallback && url.origin === pageUrl.origin && effects.test(url.pathname)) {
              errors.push(location + " eagerly references " + url.pathname + " (fx must load after the trigger)");
            }
          } catch {
            errors.push(location + " has an invalid preload URL");
          }
        }
      }
    }

    if (tag === "astro-island") {
      for (const name of ["component-url", "renderer-url"]) {
        if (attrs.has(name)) addScript(attrs.get(name), location + " " + name, pageUrl, true);
      }
    }
  }
}

async function checkPage(route, html, settings, files, loadScript, parseScript) {
  const classification = routeClass(route, settings);
  const errors = classification ? [] : ["No route class matched"];
  const contributors = [];
  const pageUrl = new URL(route, settings.origin);
  const graph = [];
  const requests = new Set();
  const visited = new Map();

  function addScript(reference, from, base, module, hero = false) {
    let url;
    try {
      if (!reference.trim()) throw new Error("Empty URL");
      url = resolveUrl(reference, base);
    } catch {
      errors.push(from + " has an empty or invalid script URL");
      return;
    }
    if (url.origin !== pageUrl.origin || !/^https?:$/.test(url.protocol)) {
      errors.push(from + " references a third-party or non-HTTP script (" + url.origin + ")");
      return;
    }
    if (reserved.test(url.pathname)) {
      errors.push(from + " references a forbidden build path");
      return;
    }
    if (effects.test(url.pathname) && !hero) {
      errors.push(from + " eagerly references " + url.pathname + " (fx must load after the trigger)");
      return;
    }
    graph.push({ url, from, module, hero });
  }

  function followImports(source, from, base, module) {
    const imports = parseScript(source);
    if (!imports) {
      errors.push("Could not read imports in " + from);
      return;
    }
    for (const { specifier, type, glob } of imports) {
      if (specifier == null || glob || (type !== "dynamic" && !module)) continue;
      if (!/^(?:\.\.?\/|\/|[a-z][a-z0-9+.-]*:)/i.test(specifier)) {
        errors.push(from + " has an unresolved bare module specifier " + JSON.stringify(specifier));
        continue;
      }
      addScript(specifier, from, base, true);
    }
  }

  htmlReferences(html, pageUrl, addScript, (label, source, module = false) => {
    if (!source) return;
    contributors.push({ source: label, ...compressed(Buffer.from(source)) });
    followImports(source, label, pageUrl, module);
  }, errors, route === "/");

  for (const { url, from, module, hero } of graph) {
    const request = url.pathname + url.search;
    if (visited.get(request) === true || visited.get(request) === module) continue;
    visited.set(request, module);
    if (!files.has(url.pathname)) {
      errors.push(from + " references missing script " + request);
      continue;
    }
    const { source, sizes } = await loadScript(url.pathname);
    if (!hero && !requests.has(request)) {
      requests.add(request);
      contributors.push({ source: request, ...sizes });
    }
    followImports(source, request, url, module);
  }

  contributors.sort((a, b) => b.brotliBytes - a.brotliBytes);
  const brotliBytes = contributors.reduce((total, item) => total + item.brotliBytes, 0);
  const gzipBytes = contributors.reduce((total, item) => total + item.gzipBytes, 0);
  const limit = classification?.brotliBytes ?? null;
  if (limit !== null && brotliBytes > limit) {
    errors.push("JavaScript uses " + brotliBytes + " B Brotli against a " + limit + " B limit");
  }
  return { route, class: classification?.name ?? null, brotliBytes, gzipBytes, limit, contributors, errors };
}

export async function checkBudgets(directory, settings = config) {
  const { files, pages, errors } = await readBuild(directory);
  const scripts = new Map();
  const imports = new Map();
  await init;

  function loadScript(path) {
    if (!scripts.has(path)) {
      scripts.set(path, readFile(files.get(path)).then((bytes) => ({
        source: bytes.toString("utf8"), sizes: compressed(bytes),
      })));
    }
    return scripts.get(path);
  }

  function parseScript(source) {
    if (!imports.has(source)) {
      try {
        imports.set(source, parseImports(source)[0]);
      } catch {
        imports.set(source, null);
      }
    }
    return imports.get(source);
  }

  const results = [];
  for (const [route, path] of pages) {
    const html = await readFile(files.get(path), "utf8");
    results.push(await checkPage(route, html, settings, files, loadScript, parseScript));
  }
  return { pages: results, errors, passed: errors.length === 0 && results.every((page) => page.errors.length === 0) };
}

function limitLabel(page) {
  if (page.class === null) return "Unclassified";
  return page.limit ?? "Exempt";
}

function failureLines(report) {
  return [...report.errors, ...report.pages.filter(({ errors }) => errors.length).flatMap((page) => {
    const largest = page.contributors.slice(0, 3).map(({ source, brotliBytes }) => source + " (" + brotliBytes + " B)");
    return [
      page.route + " (Brotli limit " + limitLabel(page) + "): " + page.errors.join(". "),
      ...(largest.length ? ["Largest contributors: " + largest.join(", ")] : []),
    ];
  })];
}

const markdown = (value) => String(value).replace(/[&<>|]/g, (char) => "&#" + char.charCodeAt(0) + ";");

async function main() {
  const report = await checkBudgets(dist);
  console.table(report.pages.map((page) => ({
    Route: page.route, Class: page.class, "Brotli (B)": page.brotliBytes, "Gzip (B)": page.gzipBytes,
    "Limit (B)": limitLabel(page), Result: page.errors.length ? "FAIL" : "PASS",
  })));
  const failures = failureLines(report);
  for (const failure of failures) console.error(failure);

  const summary = [
    "## Route JavaScript budgets",
    "",
    "| Route | Class | Brotli (B) | Gzip (B) | Limit (B) | Result |",
    "| --- | --- | ---: | ---: | ---: | --- |",
    ...report.pages.map((page) => "| " + [
      page.route, page.class ?? "Unclassified", page.brotliBytes, page.gzipBytes,
      limitLabel(page), page.errors.length ? "FAIL" : "PASS",
    ].map(markdown).join(" | ") + " |"),
    "",
    ...failures.map((failure) => "- " + markdown(failure)),
    "",
  ].join("\n");
  await mkdir(reportDir, { recursive: true });
  await writeFile(new URL("budgets.json", reportDir), JSON.stringify(report, null, 2) + "\n");
  await writeFile(new URL("budgets.md", reportDir), summary);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
  if (!report.passed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
