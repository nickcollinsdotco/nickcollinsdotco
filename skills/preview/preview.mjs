#!/usr/bin/env node
// /preview: publish one standalone HTML prototype to a public Vercel link, after checks.
// Usage: node preview.mjs <publish|revoke|renew|delete|status|index> ...  (see SKILL.md)

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEAM = process.env.PREVIEW_VERCEL_TEAM ?? process.env.NC_VERCEL_TEAM ?? ''; // Vercel team slug (required)
const OPS_DIR = process.env.PREVIEW_OPS_DIR ?? process.env.NC_OPS_DIR ?? path.join(os.homedir(), 'DEV', 'previews'); // private registry repo
const REGISTRY = path.join(OPS_DIR, 'registry.json');
const REPOS_DIR = process.env.PREVIEW_REPOS_DIR ?? process.env.NC_REPOS_DIR ?? path.join(os.homedir(), 'DEV'); // where e.source.repo is checked out
const OLD_DAYS = 90; // status lists public links older than this, as a reminder only
const MAX_BYTES = 40 * 1024 * 1024;
const PUBLIC = 'all_except_custom_domains'; // Standard Protection: production domain open, everything else behind login
const LOCKED = 'all'; // All Deployments: nothing open

const ALLOWED_HOSTS = new Set([
  'www.w3.org', 'w3.org', 'fonts.googleapis.com', 'fonts.gstatic.com',
  'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com',
]);
const DENY_DIRS = new Set(['references', 'shots', 'research', 'node_modules', '.git', '.vercel', 'scripts']);
const DENY_FILE = [/\.md$/i, /^\.env/i, /\.map$/i, /\.pem$/i, /\.key$/i, /\.p12$/i, /^id_(rsa|ed25519)/];
const TEXT_EXT = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.xml']);
const FAKE_EMAIL_DOMAIN = /(^|\.)(example\.(com|org|net)|test|invalid|example)$/i;
const NOT_A_DOMAIN = /\.(png|jpe?g|gif|svg|webp|avif|css|js|mjs|woff2?|ttf)$/i;
// Visible text that must not go public: staff names and pointers into production code or private lab folders.
// Checked on the staged copy (comments already dropped). A page that needs them gets a share copy (see share()).
// Extra rules per person or client: <OPS_DIR>/deny.json, e.g.
//   [{ "pattern": "\\bAlex\\b", "why": "staff name" }, { "pattern": "\\bclient\\.com\\b", "flags": "i", "why": "client host" }]
const DENY_WORDS = [
  [/\b(?:references|shots|research)\/[\w.-]/, 'path into a private folder'],
  ...(() => {
    try { return JSON.parse(fs.readFileSync(path.join(OPS_DIR, 'deny.json'), 'utf8')).map((r) => [new RegExp(r.pattern, r.flags ?? ''), r.why ?? 'deny.json rule']); }
    catch { return []; }
  })(),
];

// ---------- small helpers ----------

const die = (msg, code = 1) => { console.error(`preview: ${msg}`); process.exit(code); };
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts }).trim();
const now = () => new Date();
const isoDate = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}

function vercelApi(endpoint, method = 'GET', body) {
  if (!TEAM) die('set PREVIEW_VERCEL_TEAM to your Vercel team slug');
  const sep = endpoint.includes('?') ? '&' : '?';
  const a = ['api', `${endpoint}${sep}slug=${TEAM}`, '--raw', '-X', method];
  if (body !== undefined) a.push('--input', '-');
  if (method === 'DELETE') a.push('--dangerously-skip-permissions');
  const r = spawnSync('vercel', a, { input: body ? JSON.stringify(body) : undefined, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`vercel api ${method} ${endpoint} failed: ${(r.stderr || r.stdout).trim().slice(0, 400)}`);
  return r.stdout.trim() ? JSON.parse(r.stdout) : {};
}

// ---------- registry ----------

function loadRegistry() {
  if (!fs.existsSync(REGISTRY)) return { previews: [] };
  return JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));
}

function saveRegistry(reg, message) {
  reg.previews.sort((a, b) => (b.lastPublished ?? '').localeCompare(a.lastPublished ?? ''));
  fs.writeFileSync(REGISTRY, JSON.stringify(reg, null, 2) + '\n');
  try {
    sh('git', ['-C', OPS_DIR, 'add', 'registry.json']);
    sh('git', ['-C', OPS_DIR, 'commit', '-m', message]);
    sh('git', ['-C', OPS_DIR, 'push', '-q']);
  } catch (e) {
    console.error(`preview: registry saved locally but git commit/push failed: ${e.message.split('\n')[0]}`);
  }
}

function findEntry(reg, key) {
  const k = key.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const e = reg.previews.find((p) => p.slug === key || p.project === key || p.project === k
    || (p.hostnames ?? []).includes(k));
  if (!e) die(`no preview matches "${key}". Run: preview.mjs status`);
  return e;
}

// ---------- staging ----------

function refsIn(file, text) {
  const ext = path.extname(file).toLowerCase();
  const refs = [];
  const push = (r) => { if (r) refs.push(r.trim()); };
  const scanCss = (t) => {
    for (const m of t.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) push(m[2]);
    for (const m of t.matchAll(/@import\s+(['"])([^'"]+)\1/gi)) push(m[2]);
  };
  const scanJs = (t) => {
    for (const m of t.matchAll(/\b(?:import|export)\s[^'"]*?from\s*(['"])([^'"]+)\1/g)) push(m[2]);
    for (const m of t.matchAll(/\bimport\s*(['"])([^'"]+)\1/g)) push(m[2]);
    for (const m of t.matchAll(/\bimport\(\s*(['"])([^'"]+)\1\s*\)/g)) push(m[2]);
    for (const m of t.matchAll(/\bfetch\(\s*(['"`])([^'"`$]+)\1/g)) push(m[2]);
    for (const m of t.matchAll(/new\s+URL\(\s*(['"`])([^'"`$]+)\1\s*,\s*import\.meta\.url/g)) push(m[2]);
  };
  if (ext === '.html' || ext === '.htm') {
    for (const tag of text.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
      if (tag[1].toLowerCase() === 'a') continue; // navigation links aren't loaded by the page
      // share images: a relative og:image / twitter:image is a file to publish (made absolute at deploy, see absoluteShareMeta)
      if (tag[1].toLowerCase() === 'meta' && /(?:property|name)\s*=\s*["'](?:og:image|twitter:image)["']/i.test(tag[2])) {
        const c = tag[2].match(/\scontent\s*=\s*(["'])([^"']*)\1/i); if (c) push(c[2]);
      }
      for (const m of tag[2].matchAll(/\s(?:src|href|poster|data-src)\s*=\s*(["'])([^"']*)\1/gi)) push(m[2]);
    }
    for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) scanCss(m[1]);
    for (const m of text.matchAll(/style\s*=\s*"([^"]*)"/gi)) scanCss(m[1]);
    for (const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) scanJs(m[1]);
  } else if (ext === '.css') scanCss(text);
  else if (ext === '.js' || ext === '.mjs') scanJs(text);
  return refs.filter((r) => r && !r.startsWith('#') && !r.startsWith('//') && !/^[a-z][a-z0-9+.-]*:/i.test(r) && !r.includes('${'));
}

function collect(entryAbs) {
  const files = new Map(); // abs -> [{ref, target}]
  const missing = [];
  const queue = [entryAbs];
  while (queue.length) {
    const f = queue.shift();
    if (files.has(f)) continue;
    const links = [];
    files.set(f, links);
    if (!TEXT_EXT.has(path.extname(f).toLowerCase())) continue;
    const text = fs.readFileSync(f, 'utf8');
    for (const ref of refsIn(f, text)) {
      if (ref.startsWith('/')) { missing.push(`${f}: root-absolute path "${ref}" isn't supported; make it relative`); continue; }
      const clean = decodeURI(ref.split(/[?#]/)[0]);
      if (!clean) continue;
      const target = path.resolve(path.dirname(f), clean);
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) { missing.push(`${path.relative(path.dirname(entryAbs), f)} → "${ref}" (not found)`); continue; }
      links.push({ ref: clean, target });
      queue.push(target);
    }
  }
  return { files, missing };
}

function commonDir(paths) {
  let parts = path.dirname(paths[0]).split(path.sep);
  for (const p of paths.slice(1)) {
    const q = path.dirname(p).split(path.sep);
    let i = 0;
    while (i < parts.length && i < q.length && parts[i] === q[i]) i++;
    parts = parts.slice(0, i);
  }
  return parts.join(path.sep) || path.sep;
}

// Map source paths to staged paths, replacing the entry's folder names with opaque ones
// so the public URL doesn't reveal product, project or ticket names.
function stagedPaths(files, entryAbs) {
  const root = commonDir([...files.keys()]);
  const chain = path.relative(root, path.dirname(entryAbs)).split(path.sep).filter(Boolean);
  const opaque = chain.map((_, i) => `s${i + 1}`);
  const map = new Map();
  for (const f of files.keys()) {
    const segs = path.relative(root, f).split(path.sep);
    let k = 0;
    while (k < chain.length && k < segs.length - 1 && segs[k] === chain[k]) k++;
    map.set(f, [...opaque.slice(0, k), ...segs.slice(k)].join('/'));
  }
  const broken = [];
  for (const [f, links] of files) {
    for (const { ref, target } of links) {
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(map.get(f)), ref.split(path.sep).join('/')));
      if (resolved !== map.get(target)) broken.push(`${map.get(f)} → "${ref}"`);
    }
  }
  return { root, map, broken };
}

function rewriteEntry(html, keepMeta = false) {
  const banner = `<div id="nc-preview-banner" onclick="this.remove()" title="Click to hide" style="position:fixed;left:8px;bottom:8px;z-index:2147483647;font:500 11px/1.4 system-ui,sans-serif;padding:4px 8px;border-radius:6px;background:rgba(0,0,0,.78);color:#fff;cursor:pointer;pointer-events:auto">Prototype · fake data · not a product commitment</div>`;
  // Default: strip the page's title, share tags and icons, so a link unfurls as "Prototype" and says nothing.
  // A brief with "Public-preview-meta: keep" keeps them (a page meant to be shared, e.g. a landing page).
  let out = keepMeta ? html : html
    .replace(/<meta\b[^>]*(?:property|name)\s*=\s*["'](?:og:|twitter:)[^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*rel\s*=\s*["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]*>\s*/gi, '');
  if (!keepMeta || !/<title>[\s\S]*?<\/title>/i.test(out)) out = /<title>[\s\S]*?<\/title>/i.test(out)
    ? out.replace(/<title>[\s\S]*?<\/title>/i, '<title>Prototype</title>')
    : out.replace(/<head\b[^>]*>/i, (m) => `${m}<title>Prototype</title>`);
  out = out.replace(/<head\b[^>]*>/i, (m) => `${m}<meta name="robots" content="noindex,nofollow">`);
  out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, `${banner}</body>`) : out + banner;
  return out;
}

function findBrief(entryAbs, gitRoot) {
  let dir = path.dirname(entryAbs);
  while (true) {
    for (const name of ['brief.md', 'prd.md', 'PREVIEW.md']) {
      const p = path.join(dir, name);
      if (fs.existsSync(p)) return p;
    }
    if (dir === gitRoot || dir === path.dirname(dir)) return null;
    dir = path.dirname(dir);
  }
}

// ---------- share copies ----------
// <page>.redact.json next to a page makes /preview publish a generated copy of it instead of the page itself:
//   { "output": "prototype-v2-share.html", "why": "…", "rules": [ { "find": "…", "with": "…", "regex": false, "count": 1 } ] }
// Rules run in order. "find" is literal unless "regex" is true (JS syntax, "flags" optional, always global; "with" may
// use $1). Every rule must match "count" times (default: at least once; "optional": true allows none, for catch-alls), so a v2 edit that moves redacted text stops
// the publish instead of leaking it. The output is regenerated on every publish; never edit it by hand.

function redactRulesFor(entryAbs) {
  const dir = path.dirname(entryAbs), base = path.basename(entryAbs);
  const own = path.join(dir, base.replace(/\.html?$/i, '.redact.json'));
  if (fs.existsSync(own)) return { rulesFile: own, source: entryAbs };
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.redact.json'))) {
    const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (r.output === base) return { rulesFile: path.join(dir, f), source: path.join(dir, f.replace(/\.redact\.json$/, '.html')) };
  }
  return null;
}

function share(found) {
  const { rulesFile, source } = found;
  const cfg = JSON.parse(fs.readFileSync(rulesFile, 'utf8'));
  if (!cfg.output || !Array.isArray(cfg.rules)) die(`${rulesFile}: needs "output" and "rules"`);
  if (!fs.existsSync(source)) die(`${rulesFile}: source page ${path.basename(source)} is missing`);
  let t = fs.readFileSync(source, 'utf8');
  const bad = [];
  cfg.rules.forEach((r, i) => {
    const re = r.regex ? new RegExp(r.find, 'g' + (r.flags ?? '').replace('g', '')) : new RegExp(r.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const n = (t.match(re) ?? []).length;
    if (r.count != null ? n !== r.count : n === 0 && !r.optional) bad.push(`rule ${i + 1} matched ${n}× (expected ${r.count ?? '≥1'}): ${r.find.slice(0, 80)}`);
    t = r.regex ? t.replace(re, r.with) : t.replace(re, () => r.with);
  });
  if (bad.length) die(`${path.basename(source)} changed where ${path.basename(rulesFile)} redacts it. Update the rules, then rerun:\n  ${bad.join('\n  ')}`);
  const note = `<!-- Generated by /preview from ${path.basename(source)} with ${path.basename(rulesFile)}${cfg.why ? ` (${cfg.why})` : ''}. Don't edit: change the source or the rules. -->\n`;
  t = /^<!doctype html>\s*\n/i.test(t) ? t.replace(/^(<!doctype html>\s*\n)/i, `$1${note}`) : note + t;
  const out = path.join(path.dirname(source), cfg.output);
  const changed = !fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== t;
  fs.writeFileSync(out, t);
  console.log(`Share:  ${cfg.output} ${changed ? 'regenerated' : 'unchanged'} from ${path.basename(source)} (${cfg.rules.length} rules)`);
  return out;
}

async function cmdShare(o) {
  const entry = o._[1] ?? die('usage: share <page.html>');
  const found = redactRulesFor(path.resolve(entry)) ?? die(`no .redact.json for ${entry}`);
  share(found);
}

function stage(entryArg) {
  let entryAbs = path.resolve(entryArg);
  if (!fs.existsSync(entryAbs)) die(`no such file: ${entryArg}`);
  const rules = redactRulesFor(entryAbs);
  if (rules) entryAbs = share(rules);
  if (!/\.html?$/i.test(entryAbs)) die('only standalone .html prototypes are supported in v1 (playground .tsx pages are not)');
  let gitRoot = null, commit = null, dirty = false;
  try {
    gitRoot = sh('git', ['-C', path.dirname(entryAbs), 'rev-parse', '--show-toplevel']);
    commit = sh('git', ['-C', gitRoot, 'rev-parse', 'HEAD']);
  } catch { /* not a git repo */ }

  const { files, missing } = collect(entryAbs);
  const { root, map, broken } = stagedPaths(files, entryAbs);
  if (gitRoot) {
    const rels = [...files.keys()].map((f) => path.relative(gitRoot, f));
    try { dirty = sh('git', ['-C', gitRoot, 'status', '--porcelain', '--', ...rels]).length > 0; } catch { /* ignore */ }
  }

  const briefPath = findBrief(entryAbs, gitRoot);
  const keepMeta = !!briefPath && /Public-preview-meta:\**\s*keep\b/i.test(fs.readFileSync(briefPath, 'utf8'));
  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nc-preview-'));
  for (const [src, rel] of map) {
    const dest = path.join(stageDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const ext = path.extname(src).toLowerCase();
    if (ext === '.css' || ext === '.html' || ext === '.htm') {
      // Comments can carry internal notes and links; the public copy drops them.
      let t = fs.readFileSync(src, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => (ext === '.css' ? '' : m));
      if (ext !== '.css') t = t.replace(/<!--(?!\[if)[\s\S]*?-->/g, '');
      if (ext !== '.css') t = t.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, a, css, b) => a + css.replace(/\/\*[\s\S]*?\*\//g, '') + b);
      fs.writeFileSync(dest, src === entryAbs ? rewriteEntry(t, keepMeta) : t);
    } else fs.copyFileSync(src, dest);
  }
  const entryRel = map.get(entryAbs);
  fs.writeFileSync(path.join(stageDir, 'vercel.json'), JSON.stringify({
    redirects: [{ source: '/', destination: `/${entryRel}`, permanent: false }],
    headers: [{ source: '/(.*)', headers: [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
    ] }],
  }, null, 2));

  const hash = createHash('sha256');
  for (const rel of [...map.values()].sort()) hash.update(rel).update(fs.readFileSync(path.join(stageDir, rel)));
  return {
    entryAbs, entryRel, stageDir, root, gitRoot, commit, dirty, map, missing, broken,
    brief: briefPath, keepMeta, sha256: hash.digest('hex'),
  };
}

// ---------- checks ----------

function check(s) {
  const fail = [];
  const warn = [];

  // 1. Brief opt-in
  if (!s.brief) fail.push('opt-in: no brief.md / prd.md / PREVIEW.md above the entry file');
  else {
    const t = fs.readFileSync(s.brief, 'utf8');
    if (!/Public-preview:\**\s*yes\b/i.test(t)) fail.push(`opt-in: ${s.brief} lacks "Public-preview: yes"`);
    if (!/Public-preview-data:\**\s*synthetic\b/i.test(t)) fail.push(`opt-in: ${s.brief} lacks "Public-preview-data: synthetic"`);
  }

  // Staging problems
  for (const m of s.missing) fail.push(`missing file: ${m}`);
  for (const b of s.broken) fail.push(`folder names can't be hidden; this reference names a folder on the entry's path: ${b}`);

  let total = 0;
  for (const [src, rel] of s.map) {
    const segs = path.relative(s.root, src).split(path.sep);
    const base = segs[segs.length - 1];
    // 2. Path denylist (checked on source paths)
    const badDir = segs.slice(0, -1).find((d) => DENY_DIRS.has(d));
    if (badDir) fail.push(`denied folder "${badDir}/": ${path.relative(s.root, src)}`);
    if (DENY_FILE.some((re) => re.test(base))) fail.push(`denied file type: ${path.relative(s.root, src)}`);
    total += fs.statSync(src).size;
    if (!TEXT_EXT.has(path.extname(src).toLowerCase())) continue;
    const text = fs.readFileSync(path.join(s.stageDir, rel), 'utf8');
    // 5. Network: absolute URLs to hosts outside the allowlist. A licence file (OFL.txt, LICENSE.txt) only cites
    //    URLs as text; nothing loads them, so it is skipped. The other checks still read it.
    const licence = /^(?:OFL|LICEN[CS]E|COPYING)[\w.-]*\.txt$/i.test(base);
    for (const m of (licence ? [] : text.matchAll(/\b(?:https?|wss?):\/\/([a-zA-Z0-9.-]+)/g))) {
      const host = m[1].toLowerCase();
      if (!ALLOWED_HOSTS.has(host)) fail.push(`outside host "${host}" in ${rel}`);
    }
    // 4. Patterns: real-looking emails (client hosts and names: deny.json)
    for (const m of text.matchAll(/\b[a-zA-Z][\w.+-]*@([a-zA-Z][a-zA-Z0-9-]*(?:\.[a-zA-Z0-9-]+)+)\b/g)) {
      const domain = m[1];
      if (NOT_A_DOMAIN.test(domain) || FAKE_EMAIL_DOMAIN.test(domain)) continue;
      fail.push(`email-like value "${m[0]}" in ${rel} (use @example.com for fake data)`);
    }
    for (const [re, what] of DENY_WORDS) {
      const m = text.match(re);
      if (m) fail.push(`${what}: "${m[0]}" in ${rel}${src === s.entryAbs ? ' (redact it in a share copy: see SKILL.md)' : ''}`);
    }
  }
  // 6. Static only, size cap
  if (fs.existsSync(path.join(s.stageDir, 'api'))) fail.push('an api/ folder would become serverless functions');
  if (total > MAX_BYTES) fail.push(`bundle is ${(total / 1048576).toFixed(1)} MB; cap is ${MAX_BYTES / 1048576} MB`);

  // 3. Secret scan
  const g = spawnSync('gitleaks', ['dir', s.stageDir, '--no-banner', '--redact', '--exit-code', '3', '--log-level', 'error'], { encoding: 'utf8' });
  if (g.error) fail.push('gitleaks is not installed (brew install gitleaks)');
  else if (g.status === 3) fail.push(`gitleaks found secrets:\n${(g.stdout + g.stderr).trim()}`);
  else if (g.status !== 0) fail.push(`gitleaks failed to run: ${(g.stderr || g.stdout).trim().slice(0, 300)}`);

  if (s.dirty) warn.push('some files have uncommitted changes; the registry records the commit, not those edits');
  if (!s.commit) warn.push('not in a git repo; nothing records where this came from');
  return { fail: [...new Set(fail)], warn };
}

// ---------- Vercel ----------

function getTeamId() {
  const t = vercelApi(`/v2/teams/${TEAM}`);
  return t.id;
}

function createProject() {
  for (let i = 0; i < 5; i++) {
    const name = `nc-p-${randomBytes(4).toString('hex').slice(0, 5)}`;
    try {
      const p = vercelApi('/v11/projects', 'POST', { name, framework: null });
      return p;
    } catch (e) { if (!/already exists|conflict/i.test(e.message)) throw e; }
  }
  die('could not create a project with a unique name');
}

function setProtection(projectId, deploymentType) {
  vercelApi(`/v9/projects/${projectId}`, 'PATCH', { ssoProtection: { deploymentType } });
  const p = vercelApi(`/v9/projects/${projectId}`);
  if (p.ssoProtection?.deploymentType !== deploymentType) throw new Error(`protection is ${JSON.stringify(p.ssoProtection)}, expected ${deploymentType}`);
  return p;
}

function deploy(dir, projectId, orgId, prod) {
  fs.mkdirSync(path.join(dir, '.vercel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.vercel', 'project.json'), JSON.stringify({ projectId, orgId }));
  const a = ['deploy', dir, '--yes', '--scope', TEAM];
  if (prod) a.push('--prod');
  const r = spawnSync('vercel', a, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`vercel deploy failed:\n${(r.stderr || r.stdout).trim().slice(-800)}`);
  // Non-TTY output is JSON: { status, deployment: { url, readyState, … } }; a TTY prints the URL last.
  let url;
  try { url = JSON.parse(r.stdout).deployment?.url; } catch { url = r.stdout.trim().split('\n').pop().trim(); }
  if (!/^https:\/\//.test(url ?? '')) throw new Error(`unexpected deploy output: ${r.stdout.slice(-300)}`);
  return url;
}

// og:image / twitter:image must be absolute for unfurls; point relative ones at this preview's own host.
function absoluteShareMeta(s, host) {
  const file = path.join(s.stageDir, s.entryRel), base = `https://${host}/${s.entryRel}`;
  const html = fs.readFileSync(file, 'utf8').replace(/<meta\b[^>]*>/gi, (tag) => {
    if (!/(?:property|name)\s*=\s*["'](?:og:image|twitter:image|og:url)["']/i.test(tag)) return tag;
    return tag.replace(/(\scontent\s*=\s*)(["'])([^"']*)\2/i, (m, a, q, v) => /^[a-z][a-z0-9+.-]*:/i.test(v) ? m : `${a}${q}${new URL(v, base).href}${q}`);
  });
  fs.writeFileSync(file, html);
  console.log(`Share tags kept; images point at https://${host}/`);
}

function productionHost(projectId, projectName) {
  const d = vercelApi(`/v9/projects/${projectId}/domains`);
  const names = (d.domains ?? []).map((x) => x.name);
  return names.find((n) => n === `${projectName}.vercel.app`) ?? names.find((n) => n.endsWith('.vercel.app')) ?? `${projectName}.vercel.app`;
}

async function status(url, follow) {
  try {
    const r = await fetch(url, { redirect: follow ? 'follow' : 'manual', headers: { 'user-agent': 'nc-preview-check' } });
    return { code: r.status, finalUrl: r.url };
  } catch (e) { return { code: 0, error: e.message }; }
}

async function waitFor(fn, ok, tries = 10) {
  let last;
  for (let i = 0; i < tries; i++) {
    last = await fn();
    if (ok(last)) return last;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return last;
}

// ---------- commands ----------

async function cmdPublish(o) {
  const entry = o._[1];
  if (!entry) die('usage: publish <entry.html> --title "…" [--slug s] [--to "who"] [--tags a,b] [--days N] [--yes]');
  const s = stage(entry);
  const { fail, warn } = check(s);

  console.log(`Entry:  ${path.relative(process.cwd(), s.entryAbs)}`);
  console.log(`Brief:  ${s.brief ?? '(none)'}`);
  console.log(`Staged: ${s.stageDir}`);
  console.log(`Files (${s.map.size}), source → public path:`);
  for (const [src, rel] of [...s.map].sort((a, b) => a[1].localeCompare(b[1]))) {
    console.log(`  ${path.relative(s.root, src)}  →  /${rel}  (${(fs.statSync(src).size / 1024).toFixed(0)} KB)`);
  }
  for (const w of warn) console.log(`WARN  ${w}`);
  if (fail.length) {
    for (const f of fail) console.log(`FAIL  ${f}`);
    die(`${fail.length} check(s) failed; nothing was published`, 1);
  }
  console.log('PASS  all checks');
  if (!o.yes) { console.log('\nNot published. Show Nick the file list above; after he confirms, rerun with --yes.'); process.exit(2); }

  const title = typeof o.title === 'string' ? o.title : die('--title is required');
  const reg = loadRegistry();
  const slug = (typeof o.slug === 'string' ? o.slug : title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let entryRec = reg.previews.find((p) => p.slug === slug && p.status !== 'deleted');
  const orgId = getTeamId();

  let project;
  if (entryRec) project = vercelApi(`/v9/projects/${entryRec.projectId}`);
  else project = createProject();
  setProtection(project.id, PUBLIC);

  const env = vercelApi(`/v10/projects/${project.id}/env`);
  if ((env.envs ?? []).length) die(`project ${project.name} has ${env.envs.length} env var(s); public previews must have none. Nothing was published.`);

  if (s.keepMeta) absoluteShareMeta(s, productionHost(project.id, project.name));

  let deployUrl;
  try { deployUrl = deploy(s.stageDir, project.id, orgId, true); } catch (e) {
    if (!entryRec) { try { vercelApi(`/v9/projects/${project.id}`, 'DELETE'); } catch { /* status will list it as a stray */ } }
    throw e;
  }
  const host = productionHost(project.id, project.name);
  const publicUrl = `https://${host}`;

  // 9. Post-deploy checks
  const pageUrl = `${publicUrl}/${s.entryRel}`;
  const pub = await waitFor(() => status(pageUrl, false), (r) => r.code === 200);
  const ver = await status(deployUrl, false);
  const prot = vercelApi(`/v9/projects/${project.id}`).ssoProtection?.deploymentType;
  const problems = [];
  if (pub.code !== 200) problems.push(`public URL returned ${pub.code}, expected 200`);
  if (ver.code === 200) problems.push('version URL is open to anyone, expected a login wall');
  if (prot !== PUBLIC) problems.push(`protection is ${prot}, expected ${PUBLIC}`);
  if (problems.length) {
    try { setProtection(project.id, LOCKED); } catch (e) { problems.push(`AND revoking failed: ${e.message}`); }
    for (const p of problems) console.log(`FAIL  ${p}`);
    die('post-deploy check failed; the project was locked (All Deployments). Nothing is public.');
  }

  const t = now();
  const rec = entryRec ?? { slug, created: isoDate(t), hostnames: [], deployments: [], sharedWith: [] };
  Object.assign(rec, {
    title,
    summary: typeof o.summary === 'string' ? o.summary : rec.summary ?? '',
    tags: typeof o.tags === 'string' ? o.tags.split(',').map((x) => x.trim()).filter(Boolean) : rec.tags ?? [],
    project: project.name,
    projectId: project.id,
    publicUrl,
    pageUrl,
    status: 'public',
    lastPublished: t.toISOString(),
    expires: o.days !== undefined ? isoDate(addDays(t, Number(o.days))) : rec.expires ?? null,
    revoked: null,
    source: {
      repo: s.gitRoot ? path.basename(s.gitRoot) : null,
      entry: s.gitRoot ? path.relative(s.gitRoot, s.entryAbs) : s.entryAbs,
      brief: s.brief && s.gitRoot ? path.relative(s.gitRoot, s.brief) : s.brief,
      commit: s.commit,
      uncommittedEdits: s.dirty,
    },
  });
  rec.deployments.unshift({ url: deployUrl, at: t.toISOString(), sha256: s.sha256, files: s.map.size });
  for (const h of [host, new URL(deployUrl).host]) if (!rec.hostnames.includes(h)) rec.hostnames.push(h);
  if (typeof o.to === 'string') rec.sharedWith.push({ who: o.to, on: isoDate(t) });
  if (!entryRec) reg.previews.push(rec);
  saveRegistry(reg, `publish ${slug}`);
  fs.rmSync(s.stageDir, { recursive: true, force: true });

  let indexNote = '';
  try { await cmdIndex({ quiet: true }); } catch (e) { indexNote = ` (index redeploy failed: ${e.message.split('\n')[0]})`; }

  console.log(`\nPUBLISHED ${slug}`);
  console.log(`Public link (send this): ${publicUrl}`);
  console.log(`This version (only you): ${deployUrl}`);
  console.log(`Expires: ${rec.expires ?? 'never (pass --days N to set a date)'}${indexNote}`);
}

// Appends a dated line to the brief the preview came from, so the lab board shows the link's state
// ("Published copy revoked|renewed|deleted: <url>"; the newest such line wins). Never fails the command.
function noteBrief(e, verb) {
  const brief = e.source?.repo && e.source?.brief && path.join(REPOS_DIR, e.source.repo, e.source.brief);
  if (!brief || !fs.existsSync(brief)) return console.log(`Brief not found, nothing noted${brief ? `: ${brief}` : ''}`);
  const src = fs.readFileSync(brief, 'utf8');
  fs.appendFileSync(brief, `${src.endsWith('\n') ? '' : '\n'}- ${isoDate(now())}: Published copy ${verb}: ${e.publicUrl}\n`);
  console.log(`Noted in ${path.relative(REPOS_DIR, brief)} (commit it with the lab's own changes)`);
}

async function cmdRevoke(o) {
  const reg = loadRegistry();
  const e = findEntry(reg, o._[1] ?? die('usage: revoke <slug|url>'));
  setProtection(e.projectId, LOCKED);
  const r = await waitFor(() => status(e.pageUrl ?? e.publicUrl, false), (x) => x.code !== 200);
  e.status = 'revoked';
  e.revoked = isoDate(now());
  saveRegistry(reg, `revoke ${e.slug}`);
  noteBrief(e, 'revoked');
  try { await cmdIndex({ quiet: true }); } catch { /* registry already saved */ }
  console.log(`REVOKED ${e.slug}: ${e.publicUrl} now returns ${r.code}${r.code === 200 ? ' (STILL OPEN, check the dashboard)' : ''}`);
}

async function cmdRenew(o) {
  const reg = loadRegistry();
  const e = findEntry(reg, o._[1] ?? die('usage: renew <slug|url> [--days N]'));
  if (e.status === 'deleted') die('that project was deleted; publish it again');
  setProtection(e.projectId, PUBLIC);
  const r = await waitFor(() => status(e.pageUrl ?? e.publicUrl, false), (x) => x.code === 200);
  e.status = 'public';
  e.revoked = null;
  e.expires = o.days !== undefined ? isoDate(addDays(now(), Number(o.days))) : null;
  saveRegistry(reg, `renew ${e.slug}`);
  noteBrief(e, 'renewed');
  try { await cmdIndex({ quiet: true }); } catch { /* registry already saved */ }
  console.log(`RENEWED ${e.slug}: ${e.publicUrl} (${r.code}), expires ${e.expires ?? 'never'}`);
}

async function cmdDelete(o) {
  const reg = loadRegistry();
  const e = findEntry(reg, o._[1] ?? die('usage: delete <slug|url>'));
  if (!o.yes) die(`this deletes Vercel project ${e.project} and every deploy in it. Rerun with --yes after Nick confirms.`, 2);
  // Tested 2026-11-14: deleting a project, or its deploys, briefly serves the old page again with no
  // login (~1 min). So lock it, make an empty tombstone the production deploy, wait until the old page
  // is gone, and only then delete the old deploys and the project. Any brief reopening shows the tombstone.
  setProtection(e.projectId, LOCKED);
  const tomb = fs.mkdtempSync(path.join(os.tmpdir(), 'nc-tomb-'));
  fs.writeFileSync(path.join(tomb, 'index.html'), '<!doctype html><meta name="robots" content="noindex"><title>Removed</title><p>This preview was removed.</p>');
  const tombUrl = deploy(tomb, e.projectId, getTeamId(), true);
  fs.rmSync(tomb, { recursive: true, force: true });
  const tombId = vercelApi(`/v13/deployments/${new URL(tombUrl).host}`).id;
  const publicHost = new URL(e.publicUrl).host;
  const alias = await waitFor(async () => { try { return vercelApi(`/v4/aliases/${publicHost}`); } catch { return {}; } }, (a) => a.deploymentId === tombId, 20);
  if (alias.deploymentId !== tombId) die(`${publicHost} still points at an old deploy; project left locked. Rerun delete in a minute.`);
  await new Promise((r) => setTimeout(r, 10000)); // let the edge pick up the alias change
  const deps = vercelApi(`/v6/deployments?projectId=${e.projectId}&limit=100`).deployments ?? [];
  for (const d of deps) if (d.uid !== tombId) vercelApi(`/v13/deployments/${d.uid}`, 'DELETE');
  vercelApi(`/v9/projects/${e.projectId}`, 'DELETE');
  e.status = 'deleted';
  e.revoked = e.revoked ?? isoDate(now());
  saveRegistry(reg, `delete ${e.slug}`);
  noteBrief(e, 'deleted');
  try { await cmdIndex({ quiet: true }); } catch { /* registry already saved */ }
  console.log(`DELETED ${e.project} (${e.slug})`);
}

async function cmdStatus(o) {
  const reg = loadRegistry();
  const today = isoDate(now());
  const list = vercelApi('/v9/projects?limit=100&search=nc-p-');
  const live = new Map((list.projects ?? []).map((p) => [p.id, p]));
  const known = new Set(reg.previews.map((p) => p.projectId));
  let expired = 0;
  for (const e of reg.previews) {
    const p = live.get(e.projectId);
    const prot = p?.ssoProtection?.deploymentType ?? (p ? 'none' : 'gone');
    const flags = [];
    if (e.status === 'public' && e.expires && e.expires < today) { flags.push('EXPIRED'); expired++; }
    const age = Math.floor((now() - new Date(e.created)) / 86400000);
    if (e.status === 'public' && age > OLD_DAYS) flags.push(`OLD (${age}d)`);
    if (e.status !== 'deleted' && !p) flags.push('MISSING ON VERCEL');
    if (e.status === 'public' && p && prot !== PUBLIC) flags.push(`protection=${prot}`);
    if (e.status === 'revoked' && p && prot !== LOCKED) flags.push(`OPEN? protection=${prot}`);
    console.log(`${e.status.padEnd(8)} ${e.slug.padEnd(32)} ${e.publicUrl}  expires ${e.expires ?? 'never'}  ${flags.join(' ')}`);
  }
  for (const [id, p] of live) if (!known.has(id)) console.log(`STRAY    ${p.name} (on Vercel, not in registry; protection=${p.ssoProtection?.deploymentType ?? 'none'})`);
  if (o.sweep) {
    for (const e of reg.previews.filter((x) => x.status === 'public' && x.expires && x.expires < today)) await cmdRevoke({ _: ['revoke', e.slug] });
  } else if (expired) console.log(`\n${expired} expired. Run: preview.mjs status --sweep to revoke them.`);
}

async function cmdIndex(o = {}) {
  const orgId = getTeamId();
  let project;
  try { project = vercelApi('/v9/projects/nc-ops'); } catch { project = vercelApi('/v11/projects', 'POST', { name: 'nc-ops', framework: null }); }
  setProtection(project.id, LOCKED);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nc-ops-'));
  for (const f of ['index.html', 'registry.json']) fs.copyFileSync(path.join(OPS_DIR, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'vercel.json'), JSON.stringify({ headers: [{ source: '/(.*)', headers: [
    { key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] }] }));
  deploy(dir, project.id, orgId, true);
  const host = productionHost(project.id, project.name);
  const r = await waitFor(() => status(`https://${host}/registry.json`, false), (x) => x.code !== 0, 3);
  fs.rmSync(dir, { recursive: true, force: true });
  if (r.code === 200) { setProtection(project.id, LOCKED); throw new Error(`index registry.json was publicly readable at https://${host}; protection re-applied, check it`); }
  if (!o.quiet) console.log(`Index: https://${host} (login required; public check returned ${r.code})`);
}

const o = args(process.argv.slice(2));
const cmds = { publish: cmdPublish, share: cmdShare, revoke: cmdRevoke, renew: cmdRenew, delete: cmdDelete, status: cmdStatus, index: cmdIndex };
const fn = cmds[o._[0]];
if (!fn) die('commands: publish | share | revoke | renew | delete | status [--sweep] | index');
fn(o).catch((e) => die(e.message));
