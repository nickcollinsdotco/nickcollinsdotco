import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readBuild } from "../../scripts/budgets.mjs";
import { addSuggestions, buildHeaders, inspectPage, publicRoutes, sitemaps } from "./build-pages.mjs";
import { buildRedirects, missingPath, redirectMap } from "./redirects.mjs";
import { heldProjectGaps, playgroundGap } from "./reviewed-gaps.mjs";
import { isPreview } from "./site.mjs";

export function checkReviewedRoutes(map, build, pages, generated = new Map()) {
  const gaps = [];
  for (const { path, disposition } of map.rows) {
    if (disposition !== "keep") continue;
    const built = build.pages.has(path) || build.files.has(path) || generated.has(path.slice(1));
    if (path === playgroundGap.path) {
      if (built) throw new Error("Remove the expected playground gap. The kept page now exists.");
      gaps.push(path + ": " + playgroundGap.reason);
    } else if (!built) {
      throw new Error("Kept route is missing from the build: " + path);
    }
  }

  const held = heldProjectGaps(map);
  const fragments = new Set(map.rows.filter(row => row.to?.startsWith("/projects#")).map(row => row.to));
  for (const target of fragments) {
    const count = pages.get("/projects")?.ids.get(target.split("#")[1]) ?? 0;
    if (held.has(target)) {
      if (count) throw new Error("Remove the expected held-card gap. The anchor now exists: " + target);
      gaps.push(target + ": " + held.get(target));
    } else if (count !== 1) {
      throw new Error("Expected one redirect destination anchor: " + target);
    }
  }
  return gaps;
}

/** @returns {import("astro").AstroIntegration} */
export default function plumbing() {
  return {
    name: "site-plumbing",
    hooks: {
      async "astro:build:done"({ dir, logger }) {
        const build = await readBuild(fileURLToPath(dir));
        if (build.errors.length) throw new Error(build.errors.join("\n"));
        if (existsSync(new URL("." + missingPath, dir))) {
          throw new Error("Reserved 404 fallback must be absent: " + missingPath);
        }
        for (const file of ["_redirects", "_headers", "sitemap.xml", "sitemap-pages.xml", "sitemap-projects.xml"]) {
          if (build.files.has("/" + file)) throw new Error("Build already contains generated file " + file);
        }

        const redirects = buildRedirects(redirectMap, build, isPreview);
        const html = new Map(await Promise.all([...build.pages].map(async ([route, path]) =>
          [route, await readFile(build.files.get(path), "utf8")])));
        const pages = new Map([...html].map(([path, text]) => [path, inspectPage(text)]));
        const routes = publicRoutes(pages, redirectMap);
        const sitemap = sitemaps(routes);
        for (const gap of checkReviewedRoutes(redirectMap, build, pages, sitemap)) logger.warn("Gate A: " + gap);
        const missing = addSuggestions(html.get("/404"), pages, routes, redirectMap);
        pages.set("/404", inspectPage(missing));
        const headers = buildHeaders(pages, isPreview);

        await Promise.all([...sitemap, ["_redirects", redirects], ["_headers", headers],
          [build.pages.get("/404").slice(1), missing]].map(([path, content]) => writeFile(new URL(path, dir), content)));
        logger.info(`${redirects.trimEnd().split("\n").length} redirect rules and ${routes.length} sitemap URLs`);
      },
    },
  };
}
