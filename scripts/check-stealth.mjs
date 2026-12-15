#!/usr/bin/env node
// Blocks commits and pushes that describe a stealth side project. Names are public (D19).
// The patterns live OUTSIDE the repo (the repo is public); this file holds none.
//
//   node scripts/check-stealth.mjs --staged            pre-commit: staged diff
//   node scripts/check-stealth.mjs --range A..B        added lines + commit messages in a range
//   node scripts/check-stealth.mjs --tree [dir]        every tracked file (or every file under dir)
//
// Pattern file: $STEALTH_NAMES_FILE, else ../nickcollinsdotco-migrate-out/stealth-names.txt
// relative to the main checkout. Format: `<text>\t<name|phrase>`, `#` comments.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 1024 * 1024 * 512 });

function patternFile() {
  if (process.env.STEALTH_NAMES_FILE) return process.env.STEALTH_NAMES_FILE;
  // --git-common-dir is the main checkout's .git, shared by every worktree.
  const common = resolve(git("rev-parse", "--git-common-dir").trim());
  return join(dirname(dirname(common)), "nickcollinsdotco-migrate-out", "stealth-names.txt");
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function loadPatterns(file) {
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line, index) => {
      const [text, kind = "name"] = line.split("\t");
      const words = text.trim().split(/\s+/).map(escape);
      // Names tolerate any separator between words ("Foo Bar", "foo-bar", "foobar").
      const source =
        kind === "phrase" ? words.join("\\s+") : `(?<![a-z0-9])${words.join("[\\s_-]*")}(?![a-z0-9])`;
      return { id: index + 1, regex: new RegExp(source, "i") };
    });
}

function scan(label, text, patterns, hits) {
  for (const { id, regex } of patterns) {
    if (regex.test(text)) hits.push(`${label} (pattern #${id})`);
  }
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const [mode, arg] = process.argv.slice(2);
const file = patternFile();

if (!existsSync(file)) {
  if (process.env.CI) {
    console.log("check-stealth: no pattern file in CI (by design); skipped.");
    process.exit(0);
  }
  console.error(`check-stealth: pattern file not found at ${file}. Refusing to continue.`);
  process.exit(2);
}

const patterns = loadPatterns(file);
const hits = [];

if (mode === "--staged") {
  for (const path of git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z").split("\0").filter(Boolean)) {
    scan(`path ${path}`, path, patterns, hits);
    scan(path, git("show", `:${path}`), patterns, hits);
  }
} else if (mode === "--range" && arg) {
  scan("commit messages", git("log", "--format=%B", arg), patterns, hits);
  const added = git("log", "-p", "--no-color", "--format=", arg)
    .split("\n")
    .filter((line) => line.startsWith("+"))
    .join("\n");
  scan("added lines / paths", added, patterns, hits);
} else if (mode === "--tree") {
  const files = arg
    ? walk(resolve(arg))
    : git("ls-files", "-z").split("\0").filter(Boolean);
  for (const path of files) {
    scan(`path ${path}`, path, patterns, hits);
    scan(path, readFileSync(path, "latin1"), patterns, hits);
  }
} else {
  console.error("usage: check-stealth.mjs --staged | --range A..B | --tree [dir]");
  process.exit(2);
}

if (hits.length) {
  // Never echo the matched text: hook output ends up in logs and transcripts.
  console.error(`check-stealth: BLOCKED. ${hits.length} match(es):`);
  for (const hit of [...new Set(hits)]) console.error(`  - ${hit}`);
  console.error("A stealth project may be named, never described. See docs/rebuild/PLAN.md, Privacy.");
  process.exit(1);
}
console.log(`check-stealth: clean (${patterns.length} patterns).`);
