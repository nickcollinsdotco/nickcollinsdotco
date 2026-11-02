import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Package only the production build. Source, notebooks and Inspo never enter it.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const files = [];
function add(file, buffer) {
  files.push({
    file,
    sha: createHash("sha1").update(buffer).digest("hex"),
    size: buffer.length,
    data: buffer.toString("base64"),
  });
}
async function collect(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    if (item.isDirectory()) await collect(path);
    else if (item.isFile()) {
      add(`lab/${relative(dist, path).replaceAll("\\", "/")}`, await readFile(path));
    }
  }
}
await collect(dist);
if (!files.some((file) => file.file === "lab/index.html")) {
  throw new Error("Production build missing. Run npm run build first.");
}
add("vercel.json", Buffer.from(JSON.stringify({
  version: 2,
  trailingSlash: true,
  // Serve the subdomain homepage directly; keep /lab/ working for existing links.
  rewrites: [{ source: "/", destination: "/lab/index.html" }],
  headers: [{ source: "/lab/assets/(.*)", headers: [
    { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
  ] }],
}, null, 2)));
await mkdir(join(root, ".local"), { recursive: true });
await writeFile(join(root, ".local/deployment-files.json"), JSON.stringify(files));
console.log(`Packaged ${files.length} public files (${files.reduce((n, file) => n + file.size, 0)} bytes) under /lab/.`);
