import { createHash, randomUUID } from "node:crypto";
import { createReadStream, existsSync, lstatSync, readdirSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { outputRoot, sortedJSON } from "../export/common.mjs";

export const source = outputRoot();
export const assets = join(dirname(source), "assets");
export const sheet = join(dirname(source), "contact-sheet");
function checkPrivatePath(path) {
  if (!existsSync(path)) return;
  const stat = lstatSync(path);
  if (stat.isSymbolicLink() || (!stat.isDirectory() && stat.nlink !== 1))
    throw Error("Linked private output path");
  if (stat.isDirectory())
    for (const name of readdirSync(path)) checkPrivatePath(join(path, name));
}
checkPrivatePath(assets);
checkPrivatePath(sheet);
export const json = async (path) => JSON.parse(await readFile(path, "utf8"));
export async function save(path, data) {
  await mkdir(dirname(path), { recursive: true });
  const temp = path + "." + randomUUID() + ".tmp";
  await writeFile(
    temp,
    typeof data === "string" || Buffer.isBuffer(data) ? data : sortedJSON(data),
  );
  await rename(temp, path);
}
export function blobPath(row) {
  if (
    !/^[a-f0-9]{64}$/.test(row.sha256) ||
    !/^[a-z0-9]+$/.test(row.format) ||
    row.localPath !== "blobs/" + row.sha256 + "." + row.format
  )
    throw Error("Invalid blob path");
  return join(assets, row.localPath);
}
export async function validBlob(row) {
  const hash = createHash("sha256");
  let bytes = 0;
  try {
    for await (const chunk of createReadStream(blobPath(row))) {
      hash.update(chunk);
      bytes += chunk.length;
    }
  } catch (e) {
    if (e.code === "ENOENT") return false;
    throw e;
  }
  return bytes === row.bytes && hash.digest("hex") === row.sha256;
}
