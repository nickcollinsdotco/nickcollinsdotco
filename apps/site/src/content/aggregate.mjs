import { file } from "astro/loaders";

/** @param {string} source */
export function parseItems(source) {
  const data = JSON.parse(source);
  if (!data || !Array.isArray(data.items) || Object.keys(data).length !== 1) {
    throw new Error('Expected an object with an "items" array');
  }

  const ids = new Set();
  for (const [index, row] of data.items.entries()) {
    if (!row || typeof row.id !== "string" || !row.id) {
      throw new Error(`Row ${index + 1} needs a non-empty top-level string id`);
    }
    if (ids.has(row.id)) throw new Error(`Duplicate id "${row.id}"`);
    ids.add(row.id);
  }
  return data.items;
}

/**
 * @param {string} path
 * @param {NonNullable<Parameters<typeof file>[1]>["parser"]} parser
 */
export function checkedFile(path, parser = parseItems) {
  return {
    name: "checked-file-loader",
    /** @param {Parameters<ReturnType<typeof file>["load"]>[0]} context */
    async load(context) {
      let parsed = false;
      let parseError;
      const loader = file(path, {
        async parser(source) {
          try {
            const result = await parser(source);
            parsed = true;
            return result;
          } catch (error) {
            parseError = error;
            throw error;
          }
        },
      });
      await loader.load(context);
      // Astro logs parser errors and returns successfully. Keep its file watcher and fail the build.
      if (!parsed) {
        const reason = parseError instanceof Error ? parseError.message : "Could not read the file";
        throw new Error(`Invalid content file ${path}: ${reason}`, { cause: parseError });
      }
    },
  };
}
