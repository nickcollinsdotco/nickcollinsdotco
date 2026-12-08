import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export const site = fileURLToPath(new URL("../", import.meta.url));
export const content = join(site, "src/content");
export const astro = join(site, "node_modules/astro/bin/astro.mjs");
export const run = promisify(execFile);

export function git(...args) {
  return run("git", args, { cwd: site, encoding: "utf8" }).then(({ stdout }) => stdout);
}

export async function build({ fails } = {}) {
  const result = run(process.execPath, [astro, "build"], {
    cwd: site,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", NO_COLOR: "1" },
  });
  if (fails) {
    await assert.rejects(result, (error) => {
      assert.match(error.stdout + error.stderr, fails);
      return true;
    });
  } else {
    await result.catch((error) => {
      throw new Error(error.stdout + error.stderr, { cause: error });
    });
  }
}

export function built(path) {
  return readFile(join(site, "dist", path), "utf8");
}

export async function pathsFrom(root) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort();
}
