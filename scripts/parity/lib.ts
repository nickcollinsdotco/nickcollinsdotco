import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const here = dirname(fileURLToPath(import.meta.url));
export const repoRoot = resolve(here, "..", "..");

export const WIDTHS = [390, 810, 1440] as const;
export type Width = (typeof WIDTHS)[number];
export const FOLD_HEIGHT: Record<Width, number> = { 390: 844, 810: 1080, 1440: 900 };
export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export interface Route {
  route: string;
  public: boolean;
  expectStatus?: number;
}

export interface FileInfo {
  bytes: number;
  sha256: string;
}

export interface Capture {
  route: string;
  width: Width;
  theme: Theme;
  base: string;
  capturedAt: string;
  status: number | null;
  finalUrl: string;
  documentHeight: number;
  truncated: boolean;
  full: FileInfo | null;
  fold: FileInfo | null;
  background: { body: string; sampledLuminance: number } | null;
  consoleErrors: string[];
  failedRequests: string[];
  settleMs: number;
  /** Images or videos within the captured height that never loaded. */
  unloadedMedia: number;
  /** Set when the capture failed; no images are kept for it. */
  error?: string;
}

const DRAFTS = /^\/(home-backup|sandbox|sw-palette)(\/|$)/;

export function loadRoutes(): Route[] {
  const routes = JSON.parse(readFileSync(join(here, "routes.json"), "utf8")) as Route[];
  for (const { route } of routes) {
    if (DRAFTS.test(route)) throw new Error(`routes.json lists a draft route: ${route}`);
  }
  return routes;
}

/** Accepts `/about`, `about` or `home`. Git Bash rewrites a leading slash into a Windows path. */
export function findRoute(routes: Route[], input: string): Route {
  const wanted = input === "home" ? "/" : `/${input.replace(/^\/+/, "")}`;
  const found = routes.find((r) => r.route === wanted);
  if (!found) {
    throw new Error(`unknown route "${input}". In Git Bash omit the leading slash ("about", "home").`);
  }
  return found;
}

export const routeSlug = (route: string): string =>
  route === "/" ? "home" : route.slice(1).replaceAll("/", "__");

export function checkLabel(label: string): string {
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(label)) throw new Error(`bad label "${label}"`);
  return label;
}

const isInside = (parent: string, child: string): boolean => {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

/** `MIGRATE_OUT/parity`. Never inside the repo: the repo is public. */
export function parityRoot(): string {
  const git = (...args: string[]): string =>
    execFileSync("git", args, { cwd: here, encoding: "utf8" }).trim();
  // --git-common-dir is the main checkout's .git, shared by every worktree.
  const mainCheckout = dirname(resolve(here, git("rev-parse", "--git-common-dir")));
  const out = resolve(
    process.env.MIGRATE_OUT ?? join(dirname(mainCheckout), "nickcollinsdotco-migrate-out"),
  );
  const worktrees = git("worktree", "list", "--porcelain")
    .split(/\r?\n/)
    .filter((line) => line.startsWith("worktree "))
    .map((line) => resolve(line.slice("worktree ".length)));
  for (const tree of [repoRoot, mainCheckout, ...worktrees]) {
    if (isInside(tree, out)) throw new Error(`MIGRATE_OUT (${out}) is inside the repo (${tree})`);
  }
  return join(out, "parity");
}

export const capturePaths = (labelDir: string, route: string, width: Width, theme: Theme) => {
  const stem = join(labelDir, routeSlug(route), `${width}-${theme}`);
  return { full: `${stem}.png`, fold: `${stem}-fold.png` };
};

export const captureKey = (c: { route: string; width: number; theme: string }): string =>
  `${c.route} ${c.width} ${c.theme}`;

export function readCaptures(labelDir: string): Capture[] {
  const file = join(labelDir, "captures.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Capture[]) : [];
}

export function writeCaptures(labelDir: string, captures: Capture[]): void {
  const file = join(labelDir, "captures.json");
  const sorted = [...captures].sort((a, b) => captureKey(a).localeCompare(captureKey(b)));
  writeFileSync(`${file}.tmp`, `${JSON.stringify(sorted, null, 2)}\n`);
  renameSync(`${file}.tmp`, file);
}

export const fileInfo = (data: Buffer): FileInfo => ({
  bytes: data.length,
  sha256: createHash("sha256").update(data).digest("hex"),
});

export const matches = (path: string, info: FileInfo | null): boolean =>
  info !== null && existsSync(path) && fileInfo(readFileSync(path)).sha256 === info.sha256;
