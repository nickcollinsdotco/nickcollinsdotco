import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { runInNewContext } from "node:vm";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { load } from "js-yaml";
import { parse } from "parse5";
import sax from "sax";
import { readBuild } from "../scripts/budgets.mjs";
import { serveBuild } from "../scripts/lighthouse.mjs";
import { buildHeaders, inspectPage, publicRoutes, sitemaps } from "../src/integrations/build-pages.mjs";
import { buildRedirects, redirectMap } from "../src/integrations/redirects.mjs";
import { checkReviewedRoutes } from "../src/integrations/plumbing.mjs";
import { heldProjectGaps, playgroundGap } from "../src/integrations/reviewed-gaps.mjs";

const app = fileURLToPath(new URL("../", import.meta.url));
const run = promisify(execFile);
const host = "https://www.nickcollins.co";
const sitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
const immutable = "public, max-age=31536000, immutable";
const held = heldProjectGaps(redirectMap);

function fetchPath(origin, path, method = "GET") {
  return fetch(origin + path, { method, redirect: "manual", signal: AbortSignal.timeout(10000) });
}

function* elements(element) {
  if (element.tagName) yield element;
  for (const child of element.childNodes ?? []) yield* elements(child);
}

function attrs(element) {
  return Object.fromEntries(element.attrs.map(({ name, value }) => [name, value]));
}

function parseXml(xml) {
  const parser = sax.parser(true);
  const stack = [];
  let root;
  parser.onopentag = tag => {
    const node = { name: tag.name, attrs: tag.attributes, text: "", children: [] };
    if (stack.length) stack.at(-1).children.push(node);
    else {
      assert.equal(root, undefined, "XML has more than one root");
      root = node;
    }
    stack.push(node);
  };
  parser.ontext = value => { if (stack.length) stack.at(-1).text += value; };
  parser.onclosetag = () => stack.pop();
  parser.write(xml).close();
  assert.ok(root, "Missing XML root");
  return root;
}

function child(node, name) {
  const matches = node.children.filter(child => child.name === name);
  assert.equal(matches.length, 1, `expected one <${name}> below <${node.name}>`);
  return matches[0];
}

function assertSitemap(index, children, expected) {
  assert.equal(index.name, "sitemapindex");
  assert.equal(index.attrs.xmlns, sitemapNamespace);
  const files = index.children.map(node => {
    assert.equal(node.name, "sitemap");
    const loc = new URL(child(node, "loc").text);
    assert.equal(loc.origin, host);
    assert.match(loc.pathname, /^\/sitemap-[a-z]+\.xml$/);
    return loc.pathname;
  });
  assert.ok(files.length > 0);
  assert.deepEqual([...files].sort(), [...children.keys()].sort());
  const urls = files.flatMap(file => {
    const root = children.get(file);
    assert.equal(root.name, "urlset");
    assert.equal(root.attrs.xmlns, sitemapNamespace);
    return root.children.map(node => {
      assert.equal(node.name, "url");
      return child(node, "loc").text;
    });
  });
  assert.deepEqual(urls.sort(), [...expected].map(route => host + route).sort(), "sitemap must list exactly the public routes");
}

async function contentEntries() {
  const entries = new Map();
  for (const collection of ["projects", "labs"]) {
    const dir = join(app, "src", "content", collection);
    for (const folder of await readdir(dir, { withFileTypes: true })) {
      if (!folder.isDirectory()) continue;
      const mdx = await readFile(join(dir, folder.name, "index.mdx"), "utf8");
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(mdx);
      assert.ok(frontmatter, "Missing frontmatter for " + folder.name);
      entries.set(`/${collection}/${folder.name}`, load(frontmatter[1]));
    }
  }
  return entries;
}

function assertHeaders(response, preview) {
  assert.equal(response.headers.get("x-robots-tag"), preview ? "noindex" : null, response.url);
  assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
  const csp = response.headers.get("content-security-policy");
  assert.match(csp, /(?:^|; )default-src 'none'(?:;|$)/);
  assert.match(csp, /(?:^|; )frame-ancestors 'none'(?:;|$)/);
  assert.match(csp, /(?:^|; )font-src 'self'(?:;|$)/);
  assert.match(csp, /(?:^|; )img-src 'self'(?:;|$)/);
  assert.match(csp, /(?:^|; )media-src 'self' https:\/\/framerusercontent\.com\/assets\/[\w]+\.mp4 https:\/\/framerusercontent\.com\/assets\/[\w]+\.mp4(?:;|$)/);
  const script = csp.split("; ").find(directive => directive.startsWith("script-src "));
  assert.match(script, /^script-src 'self'( 'sha256-[A-Za-z0-9+/]+='){2}$/);
  return script;
}

async function checkMap(origin, preview, pages, t) {
  const rows = redirectMap.rows.filter(row => row.mechanism !== "cloudflare-rule");
  let notedPlayground = false;
  for (const row of rows) {
    let status = (preview ? row.previewStatus : undefined) ?? row.status ?? 404;
    if (row.path === playgroundGap.path) {
      assert.ok(!pages.has(row.path), "remove the resolved playground exception");
      status = 404;
      notedPlayground = true;
    }
    for (const method of ["GET", "HEAD"]) {
      const response = await fetchPath(origin, row.path, method);
      assert.equal(response.status, status, method + " " + row.path);
      assert.equal(response.headers.get("location"), row.rewriteStatus ? null : row.to ?? null, method + " " + row.path);
      assertHeaders(response, preview);
      if (method === "HEAD") assert.equal(await response.text(), "");
      else await response.arrayBuffer();
    }
    if (row.disposition === "redirect" && row.to.startsWith("/")) {
      const next = await fetchPath(origin, row.to, "HEAD");
      assert.equal(next.headers.get("location"), null, "redirect chain from " + row.path);
      assert.equal(next.status, ["/404", playgroundGap.path].includes(row.to) ? 404 : 200);
    }
  }
  if (notedPlayground) t.diagnostic("Gate A: " + playgroundGap.reason);
  const card = rows.find(row => !row.alias && row.to?.startsWith("/projects#"));
  const query = "?ref=x&ref=y%20z";
  for (const [path, status, location] of [
    [card.path + query, preview ? 307 : 308, card.to.replace("#", query + "#")],
    ["/invoice/" + query, 308, "https://invoice.nickcollins.co/" + query],
    ["/about.html" + query, 307, "/about" + query],
  ]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await fetchPath(origin, path, method);
      assert.equal(response.status, status, path);
      assert.equal(response.headers.get("location"), location, path);
      assertHeaders(response, preview);
      await response.text();
    }
  }
}

for (const env of ["preview", "production"]) {
  test(`plumbing in ${env}`, { timeout: 120000 }, async t => {
    const output = await mkdtemp(join(tmpdir(), "site-plumbing-"));
    t.after(() => rm(output, { recursive: true, force: true }));
    const envVars = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" };
    const buildStart = new Date();
    if (env === "production") envVars.SITE_ENV = env;
    else delete envVars.SITE_ENV;
    await run(process.execPath, ["node_modules/astro/bin/astro.mjs", "build", "--outDir", output],
      { cwd: app, env: envVars, maxBuffer: 1024 * 1024 }).catch(error => {
      throw new Error(error.stdout + "\n" + error.stderr, { cause: error });
    });

    const { files, pages } = await readBuild(output);
    const { origin, close } = await serveBuild(output);
    t.after(close);
    const preview = env === "preview";
    const entries = await contentEntries();
    const redirected = new Set(redirectMap.rows.filter(row => row.disposition === "redirect").map(row => row.path));
    const expectedPublic = new Set([...pages.keys()].filter(route =>
      route !== "/404" && !redirected.has(route) && !["unlisted", "delisted"].includes(entries.get(route)?.visibility)));
    await checkMap(origin, preview, pages, t);

    let missing;
    for (const [path] of pages) {
      if (redirected.has(path)) continue;
      const response = await fetchPath(origin, path);
      assert.equal(response.status, path === "/404" ? 404 : 200, path);
      const csp = assertHeaders(response, preview);
      const html = await response.text();
      const nodes = [...elements(parse(html))];
      const scripts = nodes.filter(node => node.tagName === "script" && !attrs(node).src);
      assert.ok(scripts.length > 0);
      for (const script of scripts) {
        const code = script.childNodes.map(child => child.value).join("");
        const fingerprint = createHash("sha256").update(code).digest("base64");
        assert.ok(csp.includes(`'sha256-${fingerprint}'`), path + " has an unhashed inline script");
        if (attrs(script).id === "nearest-match") {
          assert.ok(Math.max(brotliCompressSync(code).length, gzipSync(code, { level: 9 }).length) < 1000);
          const anchor = nodes.find(node => attrs(node).id === "nearest-match-link");
          assert.ok(Object.hasOwn(attrs(anchor), "hidden"));
          for (const [pathname, destination] of [
            ["/projecs", "/projects"],
            ["/projects/winy", "/projects#winny"],
            ["/404", undefined],
          ]) {
            const link = { dataset: { routes: attrs(anchor)["data-routes"] }, hidden: true };
            const document = { getElementById: () => link };
            runInNewContext(code, { document, location: { pathname } }, { timeout: 1000 });
            assert.equal(link.href, destination);
            assert.equal(link.hidden, destination === undefined);
          }
          for (const href of ["/", "/projects", "/about", "/stack", "/contact"]) {
            assert.ok(nodes.some(node => node.tagName === "a" && attrs(node).href === href), "missing fallback link to " + href);
          }
        }
      }
      const meta = nodes.some(node => node.tagName === "meta" && attrs(node).name === "robots" &&
        attrs(node).content === "noindex");
      assert.equal(meta, path === "/404" || entries.get(path)?.visibility === "unlisted", path);
      assert.ok(nodes.some(node => node.tagName === "link" && attrs(node).rel === "alternate" &&
        attrs(node).type === "application/rss+xml" && attrs(node).href === "/rss.xml"), path);
      if (path === "/404") missing = html;
      if (path === "/projects") {
        for (const target of new Set(redirectMap.rows.map(row => row.to).filter(to => to?.startsWith("/projects#")))) {
          const matches = nodes.filter(node => attrs(node).id === target.split("#")[1]).length;
          if (held.has(target)) t.diagnostic("Gate A: " + target + ": " + held.get(target));
          assert.equal(matches, held.has(target) ? 0 : 1, target);
        }
      }
    }
    for (const path of ["/404.html", "/projecs", "/invoice/anything", "/_redirects", "/_headers"]) {
      const response = await fetchPath(origin, path);
      assert.equal(response.status, 404, path);
      assertHeaders(response, preview);
      assert.equal(await response.text(), missing, path);
    }
    for (const prefix of ["/_astro/", "/fonts/"]) {
      const file = [...files.keys()].find(path => path.startsWith(prefix));
      assert.ok(file, prefix);
      const response = await fetchPath(origin, file, "HEAD");
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), immutable);
      assertHeaders(response, preview);
    }
    for (const [path, file] of files) {
      if (/\.(?:html|m?js|css)$/.test(path)) {
        assert.doesNotMatch(await readFile(file, "utf8"), /googletagmanager\.com|google-analytics\.com|\bgtag\s*\(|\bG-[A-Z0-9]{8,12}\b/i, path);
      }
    }

    const document = async path => {
      const response = await fetchPath(origin, path);
      assert.equal(response.status, 200, path);
      assertHeaders(response, preview);
      return response.text();
    };
    assert.equal(await document("/robots.txt"), preview ? "User-agent: *\nDisallow: /\n"
      : `User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`);
    const sitemap = parseXml(await document("/sitemap.xml"));
    const children = new Map();
    for (const path of [...files.keys()].filter(path => /^\/sitemap-.*\.xml$/.test(path))) {
      children.set(path, parseXml(await document(path)));
    }
    assertSitemap(sitemap, children, expectedPublic);

    const rss = parseXml(await document("/rss.xml"));
    assert.equal(rss.name, "rss");
    assert.equal(rss.attrs.version, "2.0");
    const channel = child(rss, "channel");
    assert.ok(child(channel, "title").text);
    assert.ok(child(channel, "description").text);
    assert.equal(child(channel, "link").text, host + "/");
    const timeline = entry => {
      const date = entry.timeline?.end ?? entry.timeline?.start ?? "";
      return /^\d{4}$/.test(date) ? date + "-Q4" : date;
    };
    const studies = [...entries].filter(([, entry]) => entry.kind === "case-study" && entry.visibility === "public")
      .sort(([aPath, a], [bPath, b]) => timeline(b).localeCompare(timeline(a)) || aPath.localeCompare(bPath));
    assert.deepEqual(channel.children.filter(node => node.name === "item").map(item => {
      const link = child(item, "link").text;
      assert.equal(child(item, "guid").text, link);
      assert.ok(expectedPublic.has(new URL(link).pathname));
      return [link, child(item, "title").text, child(item, "description").text];
    }), studies.map(([route, entry]) => [host + route, entry.title, entry.summary]));

    const security = await document("/.well-known/security.txt");
    assert.ok(security.endsWith("\n"));
    const fields = Object.fromEntries(security.trimEnd().split("\n").map(line => line.split(/: (.*)/).slice(0, 2)));
    assert.deepEqual(Object.keys(fields).sort(), ["Canonical", "Contact", "Expires", "Preferred-Languages"]);
    assert.equal(fields.Contact, "mailto:hi@nickcollins.co");
    assert.equal(fields.Canonical, host + "/.well-known/security.txt");
    assert.equal(fields["Preferred-Languages"], "en");
    assert.match(fields.Expires, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    const expiry = new Date(fields.Expires);
    assert.equal(expiry.getUTCFullYear(), buildStart.getUTCFullYear() + 1);
    assert.ok(expiry.getTime() - Date.now() >= 364 * 86400000);
    assert.ok(expiry.getTime() - Date.now() <= 366 * 86400000);
  });
}

test("plumbing checks reject planted defects", () => {
  const build = { files: new Map(), pages: new Map([
    ["/projects", "/projects.html"], ["/projects/skilling", "/projects/skilling.html"], ["/built", "/built.html"],
  ]) };
  const change = mutate => {
    const copy = structuredClone(redirectMap);
    mutate(copy, copy.rows.find(row => row.path === "/portfolio"));
    return copy;
  };
  assert.doesNotThrow(() => buildRedirects(redirectMap, build, true));
  assert.throws(() => buildRedirects(change((_, row) => { row.to = "/missing"; }), build, true), /destination is missing/);
  assert.throws(() => buildRedirects(change((_, row) => { row.to = "/invoice"; }), build, true), /Redirect chain/);
  assert.throws(() => buildRedirects(change((_, row) => { row.path = "/built"; }), build, true), /built asset/);
  assert.throws(() => buildRedirects(change(map => { map.generatedFrom = "wrong"; }), build, true), /digest changed/);
  assert.throws(() => buildRedirects(change((_, row) => { row.to = "/projects?" + "x".repeat(1000); }),
    build, true), /line limit exceeded/);
  assert.throws(() => buildRedirects(change(map => {
    for (let i = 0; i < 2000; i++) map.rows.push({
      path: "/extra-" + i, to: "/projects", status: 308, mechanism: "_redirects",
    });
  }), build, true), /Too many static/);
  build.files.set("/__not-found/index.html", "file");
  assert.throws(() => buildRedirects(redirectMap, build, true), /fallback must be absent/);

  const theme = '<script id="theme-choice">document.documentElement.dataset.theme = "light"</script>';
  const html = new Map([
    ["/", inspectPage(theme)],
    ["/404", inspectPage(theme + '<script id="nearest-match">void 0</script>')],
    ["/quiet", inspectPage('<meta name="robots" content="noindex">')],
  ]);
  assert.doesNotThrow(() => buildHeaders(html, true));
  assert.deepEqual(publicRoutes(html, redirectMap), ["/"]);
  const planted = sitemaps(["/", "/quiet"]);
  assert.throws(() => assertSitemap(parseXml(planted.get("sitemap.xml")),
    new Map([["/sitemap-pages.xml", parseXml(planted.get("sitemap-pages.xml"))]]), ["/"]), /exactly the public routes/);
  html.set("/quiet", inspectPage(theme + "<script>void 1</script>"));
  assert.throws(() => buildHeaders(html, true), /missing from the CSP allowlist/);
  html.set("/quiet", inspectPage(theme.replace("light", "dark")));
  assert.throws(() => buildHeaders(html, true), /missing from the CSP allowlist/);
});

test("reviewed exceptions expire when the page or anchor appears", () => {
  const map = { rows: redirectMap.rows.filter(row => row.path === playgroundGap.path || held.has(row.to)) };
  const build = { files: new Map(), pages: new Map() };
  const pages = new Map([["/projects", inspectPage("<main></main>")]]);
  assert.deepEqual(checkReviewedRoutes(map, build, pages), [
    playgroundGap.path + ": " + playgroundGap.reason,
    ...[...held].map(([target, reason]) => target + ": " + reason),
  ]);
  build.pages.set(playgroundGap.path, "/playground.html");
  assert.throws(() => checkReviewedRoutes(map, build, pages), /kept page now exists/);
  build.pages.delete(playgroundGap.path);
  for (const target of held.keys()) {
    pages.set("/projects", inspectPage(`<article id="${target.split("#")[1]}"></article>`));
    assert.throws(() => checkReviewedRoutes(map, build, pages), /anchor now exists/);
  }
});

test("authored rules win over assets and run once", async t => {
  const dir = await mkdtemp(join(tmpdir(), "site-plumbing-rules-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const [file, text] of [
    ["portfolio.html", "Old portfolio"],
    ["projects.html", "Current projects"],
    ["404.html", "Custom fallback"],
    ["_redirects", "/portfolio /projects?set=1#card 308\n/portfolio /never 307\n/rewrite /projects 200\n/bypass /portfolio 200\n"],
    ["_headers", "/*\n  X-Test: global\n/rewrite\n  X-Test: incoming\n/projects\n  X-Test: target\n"],
  ]) await writeFile(join(dir, file), text);
  const { origin, close } = await serveBuild(dir);
  t.after(close);
  const response = await fetchPath(origin, "/portfolio?ref=x");
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "/projects?set=1#card");
  assert.equal(response.headers.get("x-test"), "global");
  const rewrite = await fetchPath(origin, "/rewrite");
  assert.equal(rewrite.status, 200);
  assert.equal(rewrite.headers.get("location"), null);
  assert.equal(rewrite.headers.get("x-test"), "global, incoming");
  assert.equal(await rewrite.text(), "Current projects");
  const bypass = await fetchPath(origin, "/bypass");
  assert.equal(bypass.status, 200);
  assert.equal(await bypass.text(), "Old portfolio");
});
