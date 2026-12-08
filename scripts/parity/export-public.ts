import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import {
  captureKey, capturePaths, checkLabel, findRoute, loadRoutes, matches, parityRoot, readCaptures,
  repoRoot, routeSlug,
} from "./lib.ts";

const MAX_TOTAL_BYTES = 40 * 1024 * 1024;
/** The WebP format can't exceed this on either side; taller pages are cropped. */
const WEBP_MAX = 16_383;

const { values } = parseArgs({
  options: {
    label: { type: "string", default: "framer" },
    only: { type: "string", multiple: true },
    "fold-only": { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
  },
});

const label = checkLabel(values.label);
const routes = loadRoutes();
const targets = values.only ? values.only.map((input) => findRoute(routes, input)) : routes;
const refused = targets.filter((t) => t.public !== true);
for (const { route } of refused) console.log(`refused (public: false): ${route}`);
if (values.only && refused.length > 0) process.exit(1);

const labelDir = join(parityRoot(), label);
const captures = readCaptures(labelDir)
  .filter((c) => !c.error && targets.some((t) => t.public === true && t.route === c.route))
  .sort((a, b) => captureKey(a).localeCompare(captureKey(b)));
if (captures.length === 0) throw new Error(`no exportable captures in ${labelDir}`);

const outDir = join(repoRoot, "docs", "rebuild", "parity", label);
const files: { path: string; data: Buffer }[] = [];
const table: string[] = [];
let total = 0;

for (const c of captures) {
  const source = capturePaths(labelDir, c.route, c.width, c.theme);
  const links: string[] = [];
  for (const kind of (values["fold-only"] ? ["fold"] as const : ["fold", "full"] as const)) {
    if (!matches(source[kind], c[kind])) throw new Error(`${source[kind]} doesn't match captures.json; re-capture`);
    const input = sharp(readFileSync(source[kind]), { limitInputPixels: false });
    const { width = c.width, height = 0 } = await input.metadata();
    const cropped = height > WEBP_MAX;
    if (cropped) input.extract({ left: 0, top: 0, width, height: WEBP_MAX });
    const data = await input.webp({ quality: 80 }).toBuffer();
    const name = `${routeSlug(c.route)}/${c.width}-${c.theme}${kind === "fold" ? "-fold" : ""}.webp`;
    files.push({ path: join(outDir, name), data });
    total += data.length;
    links.push(
      kind === "fold"
        ? `<a href="${name}"><img src="${name}" width="160"></a>`
        : `[full](${name})${cropped ? " (cropped)" : ""}`,
    );
  }
  table.push(`| \`${c.route}\` | ${c.width} | ${c.theme} | ${links.join(" | ")} |`);
}

for (const f of files) console.log(`${(f.data.length / 1024).toFixed(0).padStart(6)} KB  ${relative(repoRoot, f.path)}`);
console.log(`${files.length} files, ${(total / 1024 / 1024).toFixed(2)} MB total (limit 40 MB)`);
if (total > MAX_TOTAL_BYTES) throw new Error("refusing: output would exceed 40 MB (narrow it with --only)");

if (values["dry-run"]) {
  console.log("dry run: nothing written");
} else {
  rmSync(outDir, { recursive: true, force: true });
  for (const f of files) {
    mkdirSync(dirname(f.path), { recursive: true });
    writeFileSync(f.path, f.data);
  }
  const index = [
    `# Parity captures: ${label}`, "",
    values["fold-only"] ? "| Route | Width | Theme | Fold |" : "| Route | Width | Theme | Fold | Full page |",
    values["fold-only"] ? "|---|---|---|---|" : "|---|---|---|---|---|",
    ...table, "",
  ];
  writeFileSync(join(outDir, "index.md"), index.join("\n"));
  console.log(`written to ${relative(repoRoot, outDir)}`);
}
