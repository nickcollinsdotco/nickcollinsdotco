export const redirectStatuses = new Set([200, 301, 302, 303, 307, 308]);
export const redirectLimit = 2000;
export const redirectLineLimit = 1000;
export const headerRuleLimit = 100;
export const headerLineLimit = 2000;

// The build emits literal paths only. Reject any other syntax rather than silently ignoring a rule.
export const literalPath = /^\/(?!\/)[\w.%~/-]*$/;

function ruleLines(text) {
  return text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith("#"));
}

export function parseRedirects(text) {
  const rules = new Map();
  for (const line of ruleLines(text)) {
    const [source, to, code = "302", ...extra] = line.split(/\s+/);
    const status = Number(code);
    if (!literalPath.test(source) || !to || extra.length || !redirectStatuses.has(status)) {
      throw new Error("Unsupported _redirects rule: " + line);
    }
    if (!rules.has(source)) rules.set(source, { to, status });
  }
  return rules;
}

export function parseHeaders(text) {
  const rules = [];
  for (const line of ruleLines(text)) {
    if (line.startsWith("/")) {
      const prefix = line.endsWith("*");
      const path = prefix ? line.slice(0, -1) : line;
      if (!literalPath.test(path)) throw new Error("Unsupported _headers path: " + line);
      rules.push({ path, prefix, entries: [] });
    } else {
      const field = /^(?:! ([\w-]+)|([\w-]+):\s*(.+))$/.exec(line);
      if (!rules.length || !field) throw new Error("Invalid _headers field: " + line);
      rules.at(-1).entries.push([(field[1] ?? field[2]).toLowerCase(), field[3]]);
    }
  }
  return rules;
}

export function applyHeaders(headers, rules, pathname) {
  const matched = new Map();
  for (const { path, prefix, entries } of rules) {
    if (prefix ? !pathname.startsWith(path) : pathname !== path) continue;
    for (const [name, value] of entries) {
      if (value === undefined) {
        delete headers[name];
        matched.delete(name);
      } else {
        matched.set(name, matched.has(name) ? matched.get(name) + ", " + value : value);
      }
    }
  }
  return { ...headers, ...Object.fromEntries(matched) };
}

export function redirectLocation(to, request) {
  const target = new URL(to, request);
  if (!target.search) target.search = request.search;
  return target.origin === request.origin ? target.pathname + target.search + target.hash : target.href;
}

function findAsset(path, files) {
  if (path === "/") return files.has("/index.html") ? "/index.html" : null;
  return [path, path + ".html", path + "/index.html"].find(path => files.has(path)) ?? null;
}

export function assetResponse(path, files) {
  // drop-trailing-slash redirects only when the canonical URL resolves to the same asset.
  const alias = /^(.*?)(?:\/index(?:\.html)?|\.html|\/)$/u.exec(path);
  if (alias && path !== "/") {
    const canonical = alias[1] || "/";
    const asset = findAsset(canonical, files);
    const originals = path.endsWith("/") ? [canonical + ".html", path + "index.html"]
      : path.endsWith(".html") ? [path, canonical + "/index.html", canonical + ".html"]
      : [canonical + ".html", path + ".html"];
    if (asset && !files.has(canonical) && originals.includes(asset) &&
      (!files.has(path) || path.endsWith(".html") && asset === path)) {
      return { status: 307, location: canonical };
    }
  }

  const file = findAsset(path, files);
  if (file) return { status: 200, file };

  let directory = path;
  while (directory) {
    directory = directory.slice(0, directory.lastIndexOf("/"));
    const fallback = directory + "/404.html";
    if (files.has(fallback)) return { status: 404, file: fallback };
  }
  return { status: 404 };
}
