import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser, type Page } from "playwright";
import { PNG } from "pngjs";
import {
  FOLD_HEIGHT, THEMES, WIDTHS, captureKey, capturePaths, checkLabel, fileInfo, findRoute,
  loadRoutes, matches, parityRoot, readCaptures, writeCaptures,
  type Capture, type Route, type Theme, type Width,
} from "./lib.ts";

const MAX_HEIGHT = 20_000;
const MIN_NAV_INTERVAL_MS = 1_000;
const IDLE_CAP_MS = 15_000;
/** Analytics and the Framer editor bar: noise, and captures shouldn't count as visits. */
const BLOCKED = /googletagmanager\.com|google-analytics\.com|events\.framer\.com|framer\.com\/edit/;

const { values } = parseArgs({
  options: {
    base: { type: "string", default: "https://www.nickcollins.co" },
    label: { type: "string", default: "framer" },
    only: { type: "string", multiple: true },
    viewport: { type: "string" },
    theme: { type: "string" },
    resume: { type: "boolean", default: false },
  },
});

function pick<T extends string | number>(all: readonly T[], value: string | undefined, name: string): readonly T[] {
  if (value === undefined) return all;
  const found = all.find((item) => String(item) === value);
  if (found === undefined) throw new Error(`--${name} must be one of ${all.join(", ")}`);
  return [found];
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

let lastNavigation = 0;
async function pace(): Promise<void> {
  await sleep(Math.max(0, lastNavigation + MIN_NAV_INTERVAL_MS - Date.now()));
  lastNavigation = Date.now();
}

/** Waits until no request has been in flight for 1s, or the cap passes. */
async function networkQuiet(pending: ReadonlySet<unknown>): Promise<void> {
  const deadline = Date.now() + IDLE_CAP_MS;
  let quietSince = Date.now();
  while (Date.now() < deadline) {
    if (pending.size > 0) quietSince = Date.now();
    else if (Date.now() - quietSince >= 1_000) return;
    await sleep(100);
  }
}

/** Scrolls top to bottom (and no further than the capture cap) to fire lazy loading and scroll-ins. */
async function scrollThrough(page: Page, viewportHeight: number): Promise<void> {
  const step = Math.floor(viewportHeight * 0.6);
  for (let y = 0; ; y += step) {
    const height = await page.evaluate((top) => {
      window.scrollTo({ top, behavior: "instant" });
      return document.documentElement.scrollHeight;
    }, y);
    await sleep(300);
    if (y + viewportHeight >= Math.min(height, MAX_HEIGHT)) return;
  }
}

async function waitForMedia(page: Page): Promise<void> {
  await page.evaluate(async (maxHeight) => {
    const cap = (work: Promise<unknown>) =>
      Promise.race([work, new Promise((done) => setTimeout(done, 10_000))]);
    await cap(document.fonts.ready);
    const inRange = (el: Element) => el.getBoundingClientRect().top + window.scrollY < maxHeight;
    const images = [...document.images].filter(inRange);
    for (const image of images) image.loading = "eager";
    await cap(Promise.all(images.map((image) => image.decode().catch(() => undefined))));
  }, MAX_HEIGHT);
}

/** A video without its dimensions has the wrong height and shifts everything below it. */
async function countUnloadedMedia(page: Page): Promise<number> {
  const count = () =>
    page.evaluate((maxHeight) => {
      const inRange = (el: Element) => el.getBoundingClientRect().top + window.scrollY < maxHeight;
      const videos = [...document.querySelectorAll("video")].filter(inRange);
      const images = [...document.images].filter(inRange);
      return videos.filter((v) => v.readyState < 2).length + images.filter((i) => !i.complete).length;
    }, MAX_HEIGHT);
  const deadline = Date.now() + 30_000;
  let unloaded = await count();
  while (unloaded > 0 && Date.now() < deadline) {
    await sleep(250);
    unloaded = await count();
  }
  return unloaded;
}

async function freezeVideos(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Stop in-view observers restarting playback after we pause.
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    await Promise.all(
      [...document.querySelectorAll("video")].map(async (video) => {
        video.autoplay = false;
        video.pause();
        const once = (name: string) =>
          new Promise((done) => {
            video.addEventListener(name, done, { once: true });
            setTimeout(done, 5_000);
          });
        if (video.readyState < 2 && video.currentSrc) {
          video.preload = "auto";
          await once("loadeddata");
        }
        if (video.currentTime !== 0) {
          const seeked = once("seeked");
          video.currentTime = 0;
          await seeked;
        }
      }),
    );
  });
}

async function hideBottomFixed(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (getComputedStyle(element).position !== "fixed") continue;
      const box = element.getBoundingClientRect();
      if (box.height > 0 && box.height < window.innerHeight / 2 && box.top > window.innerHeight / 2) {
        element.style.setProperty("visibility", "hidden", "important");
        for (const child of element.querySelectorAll<HTMLElement>("*")) {
          child.style.setProperty("visibility", "hidden", "important");
        }
      }
    }
  });
}

const luminance = (r: number, g: number, b: number): number => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** Median luminance down both edges of the screenshot, where only page background should be. */
function edgeLuminance(png: Buffer): number {
  const { data, width, height } = PNG.sync.read(png);
  const samples: number[] = [];
  for (let y = 0; y < height; y += 8) {
    for (const x of [2, width - 3]) {
      const i = (y * width + x) * 4;
      samples.push(luminance(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0));
    }
  }
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)] ?? 0;
}

function assertTheme(theme: Theme, bodyColor: string, sampled: number): void {
  const [r, g, b, alpha = 1] = (bodyColor.match(/[\d.]+/g) ?? []).map(Number);
  if (r === undefined || g === undefined || b === undefined || alpha === 0) {
    throw new Error(`theme assertion: no body background colour ("${bodyColor}")`);
  }
  const ok = (value: number) => (theme === "dark" ? value < 0.25 : value > 0.75);
  if (!ok(luminance(r, g, b)) || !ok(sampled)) {
    throw new Error(`theme assertion: wanted ${theme}, body ${bodyColor}, sampled luminance ${sampled.toFixed(2)}`);
  }
}

async function capture(
  browser: Browser, base: string, labelDir: string, target: Route, width: Width, theme: Theme,
): Promise<Capture> {
  const result: Capture = {
    route: target.route, width, theme, base, capturedAt: new Date().toISOString(),
    status: null, finalUrl: "", documentHeight: 0, truncated: false,
    full: null, fold: null, background: null, consoleErrors: [], failedRequests: [], settleMs: 0, unloadedMedia: 0,
  };
  const paths = capturePaths(labelDir, target.route, width, theme);
  rmSync(paths.full, { force: true });
  rmSync(paths.fold, { force: true });

  const viewportHeight = FOLD_HEIGHT[width];
  const context = await browser.newContext({
    viewport: { width, height: viewportHeight },
    deviceScaleFactor: 1,
    colorScheme: theme,
    locale: "en-GB",
    timezoneId: "Europe/Madrid",
    serviceWorkers: "block",
  });
  try {
    // tsx wraps named functions in `__name()`, which doesn't exist in the page.
    await context.addInitScript("globalThis.__name = (fn) => fn;");
    // The site's theme switcher persists here and overrides prefers-color-scheme.
    await context.addInitScript((value) => {
      localStorage.setItem("currentToggleState", value);
      localStorage.setItem("theme", value);
    }, theme);
    await context.route(BLOCKED, (route) => route.abort("blockedbyclient"));
    const page = await context.newPage();
    const pending = new Set<unknown>();
    page.on("console", (message) => {
      const text = message.text();
      // Our own blocking isn't the page's error.
      if (message.type() !== "error" || text.includes("ERR_BLOCKED_BY_CLIENT") || BLOCKED.test(text)) return;
      result.consoleErrors.push(text.slice(0, 500));
    });
    page.on("pageerror", (error) => result.consoleErrors.push(error.message.slice(0, 500)));
    page.on("request", (request) => {
      // Videos stream with open range requests; they're awaited by readyState instead.
      if (request.resourceType() !== "media") pending.add(request);
    });
    page.on("requestfinished", (request) => pending.delete(request));
    page.on("requestfailed", (request) => {
      pending.delete(request);
      const reason = request.failure()?.errorText ?? "failed";
      // Aborted media is the browser dropping a range request, not a failure.
      if (BLOCKED.test(request.url()) || (request.resourceType() === "media" && reason === "net::ERR_ABORTED")) return;
      result.failedRequests.push(`${reason} ${request.url()}`);
    });
    page.on("response", (response) => {
      if (response.status() >= 400 && response.request().resourceType() !== "document") {
        result.failedRequests.push(`${response.status()} ${response.url()}`);
      }
    });

    await pace();
    const started = Date.now();
    const response = await page.goto(new URL(target.route, base).href, { waitUntil: "load", timeout: 60_000 });
    result.status = response?.status() ?? null;
    result.finalUrl = page.url();
    const expected = target.expectStatus ?? 200;
    if (result.status !== expected) throw new Error(`HTTP ${result.status}, expected ${expected}`);

    await networkQuiet(pending);
    await scrollThrough(page, viewportHeight);
    await waitForMedia(page);
    await networkQuiet(pending);
    result.unloadedMedia = await countUnloadedMedia(page);
    await freezeVideos(page);
    // Framer's Ticker moves by rAF, which `animations: "disabled"` can't stop: pin it at its start.
    await page.addStyleTag({
      content: 'ul[style*="list-style-type: none"][style*="translate"] { transform: none !important; }',
    });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    // Framer's scroll-linked header and appear springs take about this long to come to rest.
    await sleep(2_500);
    result.settleMs = Date.now() - started;

    result.documentHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    result.truncated = result.documentHeight > MAX_HEIGHT;
    const options = { animations: "disabled", caret: "hide", timeout: 120_000 } as const;
    const fold = await page.screenshot(options);
    // A bottom-fixed dock or blur would land mid-page in a full-page image; the fold keeps it.
    await hideBottomFixed(page);
    const full = await page.screenshot({
      ...options,
      fullPage: true,
      ...(result.truncated ? { clip: { x: 0, y: 0, width, height: MAX_HEIGHT } } : {}),
    });

    const body = await page.evaluate(() => {
      const colour = getComputedStyle(document.body).backgroundColor;
      return colour === "rgba(0, 0, 0, 0)"
        ? getComputedStyle(document.documentElement).backgroundColor
        : colour;
    });
    const sampled = edgeLuminance(full);
    result.background = { body, sampledLuminance: Number(sampled.toFixed(3)) };
    assertTheme(theme, body, sampled);

    mkdirSync(dirname(paths.full), { recursive: true });
    writeFileSync(paths.full, full);
    writeFileSync(paths.fold, fold);
    result.full = fileInfo(full);
    result.fold = fileInfo(fold);
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
  } finally {
    await context.close();
  }
  return result;
}

const base = values.base;
const label = checkLabel(values.label);
const routes = loadRoutes();
const targets = values.only ? values.only.map((input) => findRoute(routes, input)) : routes;
const widths = pick(WIDTHS, values.viewport, "viewport");
const themes = pick(THEMES, values.theme, "theme");
const labelDir = join(parityRoot(), label);
mkdirSync(labelDir, { recursive: true });

const captures = new Map(readCaptures(labelDir).map((c) => [captureKey(c), c]));
const jobs = targets.flatMap((target) =>
  widths.flatMap((width) => themes.map((theme) => ({ target, width, theme }))),
);
console.log(`${jobs.length} captures -> ${labelDir}`);

let browser = await chromium.launch();
let failed = 0;
const started = Date.now();
try {
  for (const [index, { target, width, theme }] of jobs.entries()) {
    const name = `[${index + 1}/${jobs.length}] ${target.route} ${width} ${theme}`;
    const key = captureKey({ route: target.route, width, theme });
    const previous = captures.get(key);
    const paths = capturePaths(labelDir, target.route, width, theme);
    if (
      values.resume && previous && !previous.error && previous.base === base &&
      matches(paths.full, previous.full) && matches(paths.fold, previous.fold)
    ) {
      console.log(`${name} skipped (resume)`);
      continue;
    }
    let result: Capture | undefined;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      if (!browser.isConnected()) browser = await chromium.launch();
      try {
        result = await capture(browser, base, labelDir, target, width, theme);
      } catch (error) {
        // The browser itself died; relaunch on the next attempt.
        await browser.close().catch(() => undefined);
        if (attempt === 2) throw error;
        continue;
      }
      if (!result.error) break;
      console.log(`${name} attempt ${attempt} failed: ${result.error}`);
    }
    if (!result) continue;
    captures.set(key, result);
    writeCaptures(labelDir, [...captures.values()]);
    if (result.error) failed += 1;
    console.log(
      result.error
        ? `${name} ERROR`
        : `${name} ok ${result.documentHeight}px${result.truncated ? " (truncated)" : ""} ${(result.settleMs / 1000).toFixed(1)}s` +
            ` errors=${result.consoleErrors.length} failedRequests=${result.failedRequests.length}` +
            (result.unloadedMedia > 0 ? ` UNLOADED=${result.unloadedMedia}` : ""),
    );
  }
} finally {
  await browser.close();
}
console.log(`done in ${Math.round((Date.now() - started) / 1000)}s, ${failed} failed`);
process.exitCode = failed > 0 ? 1 : 0;
