import { join } from "node:path";
import { assets, save } from "./common.mjs";
import {
  index,
  manifest,
  projects,
  byHash,
  items,
  publicImages,
} from "./inventory.mjs";

const rows = index.assets;
const lines = ["# Media inventory", ""];
const section = (title) => lines.push("", "## " + title, "");
const table = (headers, data) => {
  lines.push(headers.join(" | "), headers.map(() => "---").join(" | "));
  for (const row of data)
    lines.push(
      row
        .map((v) =>
          String(v ?? "unknown")
            .replaceAll("|", "\\|")
            .replaceAll("\n", " "),
        )
        .join(" | "),
    );
  if (!data.length) lines.push("", "None.");
};
const totals = (list) => [
  list.length,
  list.reduce((sum, a) => sum + (a.bytes ?? 0), 0),
  list.filter((a) => a.bytes == null).length,
];
const summary = (label, groups) =>
  table(
    [label, "Count", "Known bytes", "Unknown sizes"],
    [...groups].map(([key, list]) => [key, ...totals([...list])]),
  );
section("By kind");
summary("Kind", Object.entries(Object.groupBy(rows, (a) => a.kind)));
section("By format");
summary(
  "Format",
  Object.entries(Object.groupBy(rows, (a) => a.format || "unknown")).sort(
    ([a], [b]) => a.localeCompare(b),
  ),
);
section("By usage");
lines.push(
  "Each URL counts once per matching group. Shared URLs appear in multiple groups.",
  "",
);
const matching = (source, slug) =>
  rows.filter((a) =>
    a.refs.some((r) => r.source === source && (!slug || r.slug === slug)),
  );
summary(
  "Usage",
  ["playground", "projects", "page", "side-projects"].map((k) => [
    k,
    matching(k),
  ]),
);
section("Projects");
summary(
  "Slug",
  projects.map((r) => [r.slug, matching("projects", r.slug)]),
);
section("Public image originals");
lines.push(
  "Public CMS rows only. Excludes thumbnailUrl fields. Shared hashes count once, assigned to the first matching group in table order.",
  "",
);
summary(
  "Group",
  [...publicImages()].map(([key, group]) => [key, group.values()]),
);
section("Exact duplicates");
const duplicates = [...byHash].filter(([, v]) => v.length > 1);
lines.push(
  duplicates.length +
    " shared hashes, " +
    duplicates.reduce((n, [, v]) => n + v.length - 1, 0) +
    " additional URLs.",
  "",
);
table(
  ["SHA-256", "Bytes each", "URLs"],
  duplicates.map(([h, v]) => [h, v[0].bytes, v.map((a) => a.url).join(" ")]),
);
const largest = [...rows].sort((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
const files = (list) =>
  table(
    ["URL", "Format", "Bytes", "Width", "Height"],
    list.map((a) => [a.url, a.format, a.bytes, a.width, a.height]),
  );
section("25 largest URLs");
files(largest.slice(0, 25));
section("Images over 2,000 px on either axis or 1,000,000 bytes");
files(
  largest.filter(
    (a) =>
      a.kind === "image" &&
      (a.width > 2000 || a.height > 2000 || a.bytes > 1e6),
  ),
);
section("Animated images");
files(rows.filter((a) => a.animated));
section("PDF candidates");
table(
  ["URL", "Final URL", "Content type", "Format", "Bytes"],
  rows
    .filter(
      (a) => /\.pdf$/i.test(new URL(a.url).pathname) || a.format === "pdf",
    )
    .map((a) => [a.url, a.finalUrl, a.contentType, a.format, a.bytes]),
);
section("Failures");
table(
  ["URL", "Status", "Message"],
  index.errors.map((a) => [a.url, a.status, a.message]),
);
section("Playground review");
lines.push(
  items.length +
    " entries from " +
    manifest.items.filter((r) => r.collection === "Playground").length +
    " manifest rows.",
  "",
);
table(
  ["Slug", "Missing image field", "Linked projects", "Hidden", "Draft"],
  items
    .filter((i) => !i.hasImage || i.projects.length || i.hidden || i.draft)
    .map((i) => [
      i.slug,
      !i.hasImage,
      i.projects.join(", "),
      i.hidden,
      i.draft,
    ]),
);
await save(join(assets, "REPORT.md"), lines.join("\n") + "\n");
