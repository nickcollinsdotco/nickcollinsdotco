import { mediaLinks } from "./common.mjs";

const availableLimits = [
  "WebPageNode exposes path, draft and collection association. Page settings for title, description and social image are unavailable through this API. Published HTML supplies live metadata.",
  "Custom code settings cover the calling plugin only. Framer does not expose a site-wide custom-code inventory through getCustomCode.",
  "getFonts lists the available font catalog and excludes custom fonts. The export includes fonts referenced by page nodes and styles, including custom-font references where Framer returns them.",
  "getPublishInfo supplies production and staging URLs. A separate inventory of configured hostnames is unavailable through the documented read API.",
];
const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const present = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  (typeof value !== "object" || Object.keys(value).length > 0);

export function buildManifest(data, live, side) {
  const assets = new Map(),
    urls = new Map(),
    items = [],
    unresolved = [...data.unresolved];
  const counts = { collections: {} };
  function trackAssets(value, ref, hint) {
    for (const [url, kind] of mediaLinks(value, hint)) {
      if (!assets.has(url))
        assets.set(url, {
          url,
          kind,
          refs: new Map(),
          bytes: null,
          sha256: null,
        });
      assets.get(url).refs.set(JSON.stringify(ref), ref);
    }
  }
  function route(path, source, state) {
    if (!urls.has(path))
      urls.set(path, {
        path,
        sources: [],
        state,
        liveStatus: null,
        inSitemap: false,
        noindex: null,
        disposition: null,
      });
    const r = urls.get(path);
    if (!r.sources.includes(source)) r.sources.push(source);
    if (
      ["live", "redirect", "hidden", "draft"].indexOf(state) >
      ["live", "redirect", "hidden", "draft"].indexOf(r.state)
    )
      r.state = state;
    return r;
  }
  for (const [source, c] of Object.entries(data.collections)) {
    counts.collections[c.collection.name] = {
      fields: c.fields.length,
      items: c.items.length,
    };
    const slugs = new Set();
    const names = new Set(c.fields.map((f) => f.name));
    for (const { id, slug, draft, fields } of c.items) {
      const bad = new Set();
      for (const f of c.fields)
        if (f.required && !present(fields[f.name]?.value)) bad.add(f.name);
      for (const [field, v] of Object.entries(fields)) {
        if (!names.has(field) || !v || !Object.hasOwn(v, "type"))
          bad.add(field);
        trackAssets(v, { source, id, slug, field });
      }
      if (!slug || slugs.has(slug))
        unresolved.push({
          collection: source,
          id,
          issue: slug ? "duplicate slug" : "empty slug",
        });
      slugs.add(slug);
      const framerHidden = fields.Hidden?.value === true;
      for (const field of bad)
        unresolved.push({
          collection: source,
          id,
          field,
          issue: "missing required value or unrecognised field data",
        });
      items.push({
        collection: c.collection.name,
        id,
        slug,
        framerHidden,
        framerDraft: draft,
        visibilityProposed:
          draft || framerHidden ? "private-pending" : "public",
        nonEmptyFieldCount: Object.values(fields).filter((f) =>
          present(f?.value),
        ).length,
        unresolvedFields: [...bad].sort(),
      });
      if (source === "projects")
        route(
          "/projects/" + slug,
          source,
          draft ? "draft" : framerHidden ? "hidden" : "live",
        );
    }
  }
  for (const c of data.leftovers)
    counts.collections[c.name] = { fields: c.fieldCount, items: c.itemCount };
  for (const p of data.pages) {
    route(p.path, "page", p.draft ? "draft" : "live");
    const ref = { source: "page", id: p.nodeId, slug: p.path };
    for (const url of p.media) trackAssets(url, ref, "file");
    for (const i of p.instances)
      trackAssets(i.controls, { ...ref, field: i.id });
  }
  let stealthIndex = 0;
  const sideProjects = side.items.map((row, index) => {
    const ref = { source: "side-projects", id: row.id ?? String(index) };
    for (const [field, v] of Object.entries(row))
      trackAssets(v, { ...ref, field }, field);
    return {
      index,
      status: row.status,
      stealth: row.stealth,
      codename: row.stealth ? "S" + ++stealthIndex : null,
      ...(row.stealth ? {} : { name: row.name }),
    };
  });
  const globalRef = {
    source: "page",
    id: data.pages.find((p) => p.path === "/").nodeId,
    slug: "/",
  };
  for (const field of ["site", "styles"])
    trackAssets(data[field], { ...globalRef, field });
  trackAssets(side.controls, { source: "side-projects", id: "controls" });
  for (const r of data.redirects) route(r.from, "redirect", "redirect");
  for (const r of live.sitemap)
    route(new URL(r.url).pathname, "sitemap", "live").inSitemap = true;
  for (const r of live.meta) {
    const path = new URL(r.url).pathname;
    const u = urls.get(path);
    if (u.state !== "draft") {
      u.liveStatus = r.status;
      u.noindex = /\b(noindex|none)\b/i.test(r.robots ?? "");
    }
    const p =
      data.pages.find((p) => p.path === path) ??
      data.pages.find((p) => p.path.startsWith("/projects/:"));
    trackAssets(r, {
      source: "page",
      id: p?.nodeId ?? path,
      slug: path,
      field: "live/meta",
    });
  }
  return {
    counts,
    items,
    sideProjects,
    assets: [...assets.values()]
      .sort((a, b) => order(a.url, b.url))
      .map((a) => ({
        ...a,
        refs: [...a.refs.entries()]
          .sort(([a], [b]) => order(a, b))
          .map(([, v]) => v),
      })),
    urls: [...urls.values()]
      .sort((a, b) => order(a.path, b.path))
      .map((r) => ({ ...r, sources: r.sources.sort() })),
    unresolved,
  };
}

export function summary(m) {
  const lines = [
    "# Framer export",
    "",
    "| Collection | Fields | Items |",
    "|---|---:|---:|",
  ];
  for (const [name, n] of Object.entries(m.counts.collections))
    lines.push("| " + name + " | " + n.fields + " | " + n.items + " |");
  lines.push(
    "",
    "## Inventory",
    "",
    m.assets.length +
      " distinct asset URLs, " +
      m.urls.length +
      " routes, " +
      m.sideProjects.length +
      " side projects.",
    "",
    "## Anomalies",
    "",
  );
  for (const r of m.urls) {
    if (r.inSitemap && r.liveStatus !== 200)
      lines.push(
        "- Sitemap route " + r.path + " returned " + r.liveStatus + ".",
      );
    if (!r.inSitemap && r.liveStatus === 200)
      lines.push(
        "- " +
          r.path +
          " returned 200 outside the sitemap" +
          (r.noindex ? " with noindex" : "") +
          ".",
      );
  }
  lines.push(
    "",
    "## Unresolved",
    "",
    ...m.unresolved.map((r) => "- " + JSON.stringify(r)),
  );
  if (!m.unresolved.length) lines.push("None.");
  lines.push(
    "",
    "## Not available",
    "",
    ...availableLimits.map((s) => "- " + s),
    "",
  );
  return lines.join("\n");
}
