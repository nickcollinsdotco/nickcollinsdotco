import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, realpathSync, readdirSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export function outputRoot() {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd: import.meta.dirname,
      encoding: "utf8",
    }).trim();
  const common = git("rev-parse", "--path-format=absolute", "--git-common-dir");
  const root = realpathSync(
    process.env.MIGRATE_OUT ||
      join(dirname(dirname(common)), "nickcollinsdotco-migrate-out"),
  );
  const trees = git("worktree", "list", "--porcelain", "-z")
    .split("\0")
    .filter((s) => s.startsWith("worktree "));
  for (const tree of trees) {
    const path = tree.slice(9);
    const rel = relative(existsSync(path) ? realpathSync(path) : path, root);
    if (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep))
      throw Error("MIGRATE_OUT is inside a worktree");
  }
  const out = resolve(root, "export");
  function rejectLinks(path) {
    const stat = lstatSync(path);
    if (stat.isSymbolicLink() || (!stat.isDirectory() && stat.nlink !== 1))
      throw Error("Linked export path: " + path);
    if (stat.isDirectory())
      for (const name of readdirSync(path)) rejectLinks(join(path, name));
  }
  if (existsSync(out)) rejectLinks(out);
  return out;
}

export const sortedJSON = (data) =>
  JSON.stringify(
    data,
    (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]]),
          )
        : v,
    2,
  ) + "\n";

export const pageFile = (page) => {
  const slug =
    page.path.slice(1).replaceAll("/", "__").replaceAll(":", "_") || "home";
  if (!/^[\w-]+$/.test(slug)) throw Error("Unsupported page filename");
  return "pages/" + (page.draft ? "drafts/" : "") + slug + ".json";
};

// Shared with the read-only Framer VM. Embedded HTML and srcset can hold multiple URLs.
export function mediaLinks(value, hint = "", found = new Map()) {
  if (typeof value === "string") {
    for (const match of value.matchAll(/https?:\/\/[^\s"'<>()\\,]+/gi)) {
      const url = match[0].replaceAll("&amp;", "&");
      const path = new URL(url).pathname;
      let kind;
      if (/\.(mp4|mov|webm|m4v|avi|m3u8)$/i.test(path)) kind = "video";
      else if (
        /\.(jpe?g|png|gif|webp|svg|avif|ico|heic|tiff?)$/i.test(path) ||
        /\/images\//.test(path)
      )
        kind = "image";
      else if (
        /\.(pdf|zip|woff2?|ttf|otf|mp3|docx?)$/i.test(path) ||
        /\/assets\//.test(path)
      )
        kind = "file";
      else if (/^(image|video|file)$/i.test(hint)) kind = hint.toLowerCase();
      if (kind) found.set(url, kind);
    }
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      const context =
        k === "value" ? value.type : /^(url|src|\d+)$/.test(k) ? hint : k;
      mediaLinks(v, context, found);
    }
  }
  return found;
}
