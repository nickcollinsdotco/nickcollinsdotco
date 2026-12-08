import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import sharp from "sharp";
import { assets, blobPath, json, save, source, validBlob } from "./common.mjs";

const started = new Date();
const { assets: manifest } = await json(join(source, "manifest.json"));
const indexPath = join(assets, "index.json");
const previous = existsSync(indexPath) ? (await json(indexPath)).assets : [];
const cached = new Map(previous.map((row) => [row.url, row]));
const journal = join(assets, "fetch.partial.jsonl");
await mkdir(assets, { recursive: true });
if (existsSync(journal)) {
  const contents = readFileSync(journal, "utf8");
  // Only newline-terminated records were fully written before interruption.
  const complete = contents.slice(0, contents.lastIndexOf("\n") + 1);
  if (complete !== contents) await save(journal, complete);
  for (const line of complete.trimEnd().split("\n").filter(Boolean)) {
    const row = JSON.parse(line);
    cached.set(row.url, row);
  }
}
let downloads = 0,
  reused = 0,
  stopped;
const rows = [],
  errors = [];
const queue = manifest.values();
const byURL = (a, b) => (a.url < b.url ? -1 : Number(a.url > b.url));

async function request(url, method, range = false) {
  return fetch(url, {
    method,
    headers: {
      "User-Agent": "Media inventory/1.0",
      "Accept-Encoding": "identity",
      ...(range && { Range: "bytes=0-0" }),
    },
    signal: AbortSignal.timeout(120000),
  });
}
function check(response) {
  if (!response.ok)
    throw Object.assign(Error("HTTP " + response.status), {
      status: response.status,
    });
}
async function inspect(asset) {
  const { url, kind, refs } = asset;
  const old = cached.get(url);
  if (old && old.kind === kind && (!old.localPath || (await validBlob(old)))) {
    reused++;
    return { ...old, refs };
  }
  const metadataOnly =
    kind === "video" || /\.(woff2?|ttf|otf)$/i.test(new URL(url).pathname);
  let response = await request(url, metadataOnly ? "HEAD" : "GET");
  try {
    if (
      metadataOnly &&
      ([405, 501].includes(response.status) ||
        (response.ok &&
          !/^\d+$/.test(response.headers.get("content-length") ?? "")))
    ) {
      await response.body?.cancel();
      response = await request(url, "GET", true);
    }
    check(response);
    const contentType =
      response.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() || null;
    const row = {
      url,
      kind,
      refs,
      finalUrl: response.url,
      contentType,
      bytes: null,
      sha256: null,
      localPath: null,
      format: contentType?.split("/")[1] || null,
      width: null,
      height: null,
      animated: null,
    };
    if (metadataOnly) {
      const length =
        response.status === 206
          ? response.headers.get("content-range")?.match(/\/(\d+)$/)?.[1]
          : response.headers.get("content-length");
      if (/^\d+$/.test(length ?? "")) row.bytes = Number(length);
      appendFileSync(journal, JSON.stringify(row) + "\n");
      return row;
    }
    const data = Buffer.from(await response.arrayBuffer());
    downloads++;
    row.bytes = data.length;
    row.sha256 = createHash("sha256").update(data).digest("hex");
    if (kind === "image") {
      const meta = await sharp(data).metadata();
      Object.assign(row, {
        format:
          meta.format === "heif" && meta.compression === "av1"
            ? "avif"
            : meta.format,
        height: meta.pageHeight || meta.height,
        width: meta.width,
        animated: (meta.pages || 1) > 1,
      });
    } else {
      row.format =
        data.subarray(0, 5).toString() === "%PDF-"
          ? "pdf"
          : contentType === "text/html"
            ? "html"
            : "bin";
    }
    row.localPath = "blobs/" + row.sha256 + "." + row.format;
    await save(blobPath(row), data);
    appendFileSync(journal, JSON.stringify(row) + "\n");
    return row;
  } finally {
    if (!response.bodyUsed) await response.body?.cancel();
  }
}
async function worker() {
  for (const asset of queue) {
    if (stopped) return;
    for (let attempt = 0; ; attempt++) {
      try {
        rows.push(await inspect(asset));
        break;
      } catch (e) {
        const blocked =
          [401, 403, 429].includes(e.status) || e.code === "ENOSPC";
        if (blocked || attempt === 3 || (e.status && e.status < 500)) {
          errors.push({
            ...asset,
            status: e.status ?? null,
            message: e.message,
          });
          if (blocked) stopped = e;
          break;
        }
        await delay(500 * 2 ** attempt);
      }
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
const seen = new Set([...rows, ...errors].map((row) => row.url));
for (const asset of manifest)
  if (!seen.has(asset.url))
    errors.push({
      ...asset,
      status: null,
      message: "Interrupted before processing",
    });
await save(indexPath, { assets: rows.sort(byURL), errors: errors.sort(byURL) });
rmSync(journal, { force: true });
await save(join(assets, "run.json"), {
  started: started.toISOString(),
  finished: new Date().toISOString(),
  durationMs: Date.now() - started.getTime(),
  downloads,
  reused,
});
console.log({
  indexed: rows.length,
  failures: errors.length,
  downloads,
  reused,
});
if (stopped) throw stopped;
if (errors.length) process.exitCode = 1;
