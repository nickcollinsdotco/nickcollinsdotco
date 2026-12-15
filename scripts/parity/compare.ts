import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import {
  captureKey, capturePaths, checkLabel, parityRoot, readCaptures, routeSlug, type Capture,
} from "./lib.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { "min-score": { type: "string" } },
});
const [a, b] = positionals.map(checkLabel);
if (!a || !b) throw new Error("usage: compare.ts <labelA> <labelB> [--min-score 0.99]");

const root = parityRoot();
const reportDir = join(root, `report-${a}-vs-${b}`);
rmSync(reportDir, { recursive: true, force: true });
mkdirSync(reportDir, { recursive: true });

const load = (label: string) =>
  new Map(readCaptures(join(root, label)).filter((c) => !c.error).map((c) => [captureKey(c), c]));
const left = load(a);
const right = load(b);
if (left.size === 0 && right.size === 0) throw new Error(`no captures under ${a} or ${b}`);

/** Places an image on a larger transparent canvas, so differing heights don't throw. */
function pad(image: PNG, width: number, height: number): PNG {
  if (image.width === width && image.height === height) return image;
  const canvas = new PNG({ width, height });
  PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
  return canvas;
}

/** Share of matching pixels over the larger canvas; area only one side has counts as different. */
function score(fileA: string, fileB: string, diffFile: string): number {
  const x = PNG.sync.read(readFileSync(fileA));
  const y = PNG.sync.read(readFileSync(fileB));
  const width = Math.max(x.width, y.width);
  const height = Math.max(x.height, y.height);
  const overlapWidth = Math.min(x.width, y.width);
  const overlapHeight = Math.min(x.height, y.height);
  const diff = new PNG({ width, height });
  pixelmatch(pad(x, width, height).data, pad(y, width, height).data, diff.data, width, height, {
    threshold: 0.1,
  });
  const overlapA = new PNG({ width: overlapWidth, height: overlapHeight });
  const overlapB = new PNG({ width: overlapWidth, height: overlapHeight });
  PNG.bitblt(x, overlapA, 0, 0, overlapWidth, overlapHeight, 0, 0);
  PNG.bitblt(y, overlapB, 0, 0, overlapWidth, overlapHeight, 0, 0);
  const changed = pixelmatch(overlapA.data, overlapB.data, null, overlapWidth, overlapHeight, { threshold: 0.1 });
  const outside = width * height - overlapWidth * overlapHeight;
  const total = changed + outside;
  if (total > 0) writeFileSync(diffFile, PNG.sync.write(diff));
  return 1 - total / (width * height);
}

interface Row {
  name: string;
  score: number | null;
  note: string;
  images: string[];
}

const rows: Row[] = [];
for (const key of [...new Set([...left.keys(), ...right.keys()])].sort()) {
  const x = left.get(key);
  const y = right.get(key);
  const known = (x ?? y) as Capture;
  for (const kind of ["full", "fold"] as const) {
    const name = `${known.route} ${known.width} ${known.theme} ${kind}`;
    const fileA = capturePaths(join(root, a), known.route, known.width, known.theme)[kind];
    const fileB = capturePaths(join(root, b), known.route, known.width, known.theme)[kind];
    if (!x || !y || !existsSync(fileA) || !existsSync(fileB)) {
      rows.push({ name, score: null, note: `missing in ${x && existsSync(fileA) ? b : a}`, images: [] });
      continue;
    }
    const diffName = `${routeSlug(known.route)}-${known.width}-${known.theme}-${kind}.png`;
    const value = score(fileA, fileB, join(reportDir, diffName));
    const url = (label: string, file: string) =>
      `../${label}/${routeSlug(known.route)}/${file.split(/[\\/]/).at(-1)}`;
    rows.push({
      name,
      score: value,
      note: kind === "full" && x.documentHeight !== y.documentHeight ? `height ${x.documentHeight} vs ${y.documentHeight}` : "",
      images: [url(a, fileA), url(b, fileB), ...(existsSync(join(reportDir, diffName)) ? [diffName] : [])],
    });
  }
}

rows.sort((p, q) => (p.score ?? -1) - (q.score ?? -1));
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const html = `<!doctype html><meta charset="utf-8"><title>${a} vs ${b}</title>
<style>body{font:14px system-ui;margin:24px}td,th{padding:4px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #ddd}img{width:200px;max-height:300px;object-fit:cover;object-position:top}</style>
<h1>${a} vs ${b}</h1><p>Score = share of matching pixels (1 = identical). Worst first.</p>
<table><tr><th>capture<th>score<th>${a}<th>${b}<th>diff</tr>
${rows
  .map(
    (r) => `<tr><td>${escape(r.name)}<br><small>${escape(r.note)}</small><td>${r.score?.toFixed(5) ?? "n/a"}${r.images
      .map((src) => `<td><a href="${escape(src)}"><img loading="lazy" src="${escape(src)}"></a>`)
      .join("")}</tr>`,
  )
  .join("\n")}
</table>`;
writeFileSync(join(reportDir, "index.html"), html);
writeFileSync(join(reportDir, "scores.json"), `${JSON.stringify(rows, null, 2)}\n`);

for (const r of rows) console.log(`${r.score?.toFixed(5) ?? "missing"}  ${r.name}  ${r.note}`);
console.log(`report: ${join(reportDir, "index.html")}`);
const min = values["min-score"] === undefined ? undefined : Number(values["min-score"]);
if (min !== undefined && rows.some((r) => r.score === null || r.score < min)) process.exitCode = 1;
