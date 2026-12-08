import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { outputRoot, pageFile } from "./common.mjs";

function verify() {
  const root = outputRoot();
  const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
  const check = (v, msg) => {
    if (!v) throw Error(msg);
  };
  const equal = (actual, expected, msg) =>
    check(
      actual === expected,
      msg + ": expected " + expected + ", found " + actual,
    );
  const projects = read("collections/projects.json"),
    playground = read("collections/playground.json");
  equal(projects.items.length, 30, "Projects items");
  equal(projects.fields.length, 121, "Projects fields");
  equal(playground.items.length, 171, "Playground items");
  equal(read("collections/leftovers.json").length, 5, "Leftover collections");
  const side = read("side-projects.json"),
    m = read("manifest.json");
  equal(side.items.length, 10, "Side projects");
  equal(side.items.filter((r) => r.stealth).length, 3, "Stealth rows");
  equal(m.sideProjects.length, side.items.length, "Side project manifest rows");
  let n = 0;
  for (const [index, row] of side.items.entries()) {
    const s = m.sideProjects[index];
    check(
      s.index === index && s.stealth === row.stealth && s.status === row.status,
      "Side project manifest mismatch",
    );
    if (s.stealth)
      check(
        !Object.hasOwn(s, "name") && s.codename === "S" + ++n,
        "Invalid stealth codename or name field",
      );
    else equal(s.name, row.name, "Public side project name");
  }
  const urls = new Map(m.urls.map((r) => [r.path, r]));
  equal(urls.size, m.urls.length, "Unique route count");
  for (const r of read("redirects.json"))
    check(r.from && urls.has(r.from), "Missing redirect source");
  check(urls.get("/invoice")?.state === "redirect", "Missing invoice redirect");
  equal(
    m.items.length,
    projects.items.length + playground.items.length,
    "Manifest item count",
  );
  for (const c of [projects, playground]) {
    const index = new Map(
      m.items
        .filter((i) => i.collection === c.collection.name)
        .map((i) => [i.id, i]),
    );
    for (const i of c.items) {
      const row = index.get(i.id);
      check(
        row &&
          row.slug === i.slug &&
          row.framerDraft === i.draft &&
          row.framerHidden === (i.fields.Hidden?.value === true),
        "Item mismatch: " + i.id,
      );
      equal(
        row.visibilityProposed,
        row.framerHidden || i.draft ? "private-pending" : "public",
        "Proposed visibility",
      );
      if (c === projects)
        check(
          urls.get("/projects/" + i.slug)?.sources.includes("projects"),
          "Missing project route: " + i.slug,
        );
    }
  }
  const fileNames = readdirSync(root, {
    recursive: true,
    withFileTypes: true,
  }).filter((e) => e.isFile());
  equal(
    fileNames.length,
    Object.keys(m.counts.files).length,
    "Output file count",
  );
  for (const name of Object.keys(m.counts.files)) {
    if (name.startsWith("pages/")) {
      const page = read(name);
      equal(name, pageFile(page), "Page filename");
      check(
        [page.texts, page.instances, page.media].every(Array.isArray) &&
          urls.has(page.path),
        "Missing page data",
      );
    } else readFileSync(join(root, name));
  }
  equal(
    Object.keys(m.counts.files).filter((p) => p.startsWith("pages/")).length,
    14,
    "Page count",
  );
  const unique = new Set();
  for (const a of m.assets) {
    check(
      new URL(a.url).protocol === "https:" && !unique.has(a.url),
      "Insecure or duplicate asset URL",
    );
    check(
      a.bytes === null && a.sha256 === null && a.refs.length > 0,
      "Invalid asset record",
    );
    unique.add(a.url);
  }
  const meta = read("live/meta.json");
  const live = new Map(meta.map((r) => [new URL(r.url).pathname, r]));
  for (const r of read("live/sitemap.json")) {
    const u = urls.get(new URL(r.url).pathname);
    check(u?.inSitemap && u.liveStatus === r.status, "Sitemap status mismatch");
  }
  for (const r of m.urls) {
    if (r.state === "draft")
      check(
        r.liveStatus === null && !live.has(r.path),
        "Draft request: " + r.path,
      );
    else if (r.sources.includes("projects") || r.inSitemap)
      check(
        live.get(r.path)?.status === r.liveStatus,
        "Missing live metadata: " + r.path,
      );
  }
  check(
    urls.get("/404")?.inSitemap && urls.get("/404").liveStatus === 404,
    "Expected /404 in sitemap with status 404",
  );
  for (const slug of [
    "skilling-onboarding-2.0",
    "skilling-trader",
    "skiller-whale",
  ]) {
    const r = urls.get("/projects/" + slug);
    check(
      r?.liveStatus === 200 && !r.inSitemap,
      "Unexpected live or sitemap state for " + slug,
    );
  }
  check(
    urls.get("/projects/skilling-trader").noindex,
    "Expected skilling-trader noindex",
  );
  check(
    urls.has("/projects/steelhat-studio") && !urls.has("/projects/steelhat"),
    "Unexpected Steelhat route",
  );
  console.log(
    "Verified 30 Projects / 121 fields, 171 Playground items, 10 side projects / 3 stealth, " +
      unique.size +
      " HTTPS assets and " +
      urls.size +
      " routes.",
  );
}
try {
  verify();
} catch (error) {
  console.error("Verification failed: " + error.message);
  process.exitCode = 1;
}
