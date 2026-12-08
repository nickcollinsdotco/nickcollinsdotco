import { join } from "node:path";
import { mediaLinks } from "../export/common.mjs";
import { assets, json, source } from "./common.mjs";

export const index = await json(join(assets, "index.json"));
export const manifest = await json(join(source, "manifest.json"));
export const projects = (await json(join(source, "collections/projects.json")))
  .items;
const playground = (await json(join(source, "collections/playground.json")))
  .items;
const byUrl = new Map(index.assets.map((a) => [a.url, a]));
export const byHash = Map.groupBy(
  index.assets.filter((a) => a.sha256),
  (a) => a.sha256,
);
const variants = (asset) =>
  asset?.sha256 ? byHash.get(asset.sha256) : asset ? [asset] : [];
export const items = playground.map((row, i) => {
  const value = (key) => row.fields[key]?.value;
  const imageURL = value("Image")?.url;
  const videoURL = value("Video")?.url;
  const image = byUrl.get(imageURL),
    video = byUrl.get(videoURL);
  const related = [...variants(image), ...variants(video)];
  const projectSlugs = new Set(
    related.flatMap((a) =>
      a.refs.filter((r) => r.source === "projects").map((r) => r.slug),
    ),
  );
  return {
    slug: row.slug,
    title: value("Title") || row.slug,
    order: value("Order"),
    image,
    video,
    type: videoURL ? "video" : "image",
    featured: !!value("Featured"),
    hidden: !!value("Hidden"),
    draft: row.draft,
    hasImage: !!imageURL,
    projects: [...projectSlugs].sort(),
    duplicate:
      variants(image).length > 1 ||
      related.some((a) =>
        a.refs.some((r) => r.source === "playground" && r.id !== row.id),
      ),
    thumb: "thumbs/" + String(i + 1).padStart(3, "0") + ".webp",
  };
});

const caseStudies = new Set([
  "orbital",
  "orbital-rule-engine",
  "orbital-design-system",
  "skilling-onboarding-2.0",
  "skilling-trader",
  "skiller-whale",
]);
export function publicImages() {
  const groups = new Map(
    ["Case studies", "Other projects", "Playground"].map((k) => [k, new Map()]),
  );
  const seen = new Set();
  function visit(value, group) {
    if (typeof value === "string") {
      for (const url of mediaLinks(value).keys()) {
        const a = byUrl.get(url);
        if (a?.kind === "image" && !seen.has(a.sha256)) {
          seen.add(a.sha256);
          group.set(a.sha256, a);
        }
      }
    } else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value))
        if (k !== "thumbnailUrl") visit(v, group);
    }
  }
  const visible = new Set(
    manifest.items
      .filter((row) => row.visibilityProposed === "public")
      .map((row) => row.id),
  );
  for (const [label, group] of groups) {
    const rows =
      label === "Playground"
        ? playground
        : projects.filter(
            (r) => caseStudies.has(r.slug) === (label === "Case studies"),
          );
    for (const row of rows) if (visible.has(row.id)) visit(row.fields, group);
  }
  return groups;
}
