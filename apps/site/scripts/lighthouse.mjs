import { createReadStream } from "node:fs";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import { contentType } from "mime-types";
import { chromium } from "playwright";
import { config, dist, readBuild, routeClass } from "./budgets.mjs";
import { applyHeaders, assetResponse, parseHeaders, parseRedirects, redirectLocation } from "../src/integrations/asset-rules.mjs";

export async function serveBuild(directory) {
  const { files, pages, errors } = await readBuild(directory);
  if (errors.length) throw new Error(errors.join("\n"));
  const redirectsFile = files.get("/_redirects");
  const headersFile = files.get("/_headers");
  // Synthetic E2E builds without Cloudflare metadata keep their existing 404 behaviour.
  const redirects = parseRedirects(redirectsFile ? await readFile(redirectsFile, "utf8")
    : "/404 /__not-found 200\n/404.html /__not-found 200\n");
  const headers = parseHeaders(headersFile ? await readFile(headersFile, "utf8") : "");
  files.delete("/_redirects");
  files.delete("/_headers");

  const server = createServer(async (request, response) => {
    let url;
    try {
      url = new URL(request.url, "http://localhost");
    } catch {
      response.writeHead(400).end();
      return;
    }
    const respond = (status, fields = {}) =>
      response.writeHead(status, applyHeaders(fields, headers, url.pathname));
    const rule = redirects.get(url.pathname);
    if (rule && rule.status !== 200) {
      respond(rule.status, { location: redirectLocation(rule.to, url) }).end();
      return;
    }

    const target = rule ? new URL(rule.to, url).pathname : url.pathname;
    const path = target.split("/").map(part => {
      try { return decodeURIComponent(part); } catch { return part; }
    }).join("/").replace(/\/{2,}/g, "/").split("/").map(encodeURIComponent).join("/");
    const asset = assetResponse(path, files);
    if (request.method !== "GET" && request.method !== "HEAD") {
      respond(405, { allow: "GET, HEAD" }).end();
      return;
    }
    if (asset.location || path !== target && asset.file) {
      const status = !redirectsFile && asset.location && path.endsWith("/") ? 308 : 307;
      respond(status, { location: (asset.location ?? path) + url.search }).end();
      return;
    }

    const file = files.get(asset.file);
    respond(asset.status, {
      "content-type": contentType(file ? extname(file) : ".txt") || "application/octet-stream",
      ...(file && !request.headers.authorization && !request.headers.range
        ? { "cache-control": "public, max-age=0, must-revalidate" } : {}),
    });
    if (request.method === "HEAD") response.end();
    else if (!file) response.end("Not found");
    else await pipeline(createReadStream(file), response).catch(() => response.destroy());
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    origin: "http://127.0.0.1:" + server.address().port,
    pages,
    close: () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

async function sample(url, port, settings) {
  try {
    const { lhr } = await lighthouse(url, { port, logLevel: "error" }, {
      extends: "lighthouse:default",
      settings: {
        formFactor: "mobile",
        screenEmulation: settings.screenEmulation,
        throttlingMethod: "simulate",
        throttling: settings.throttling,
        onlyAudits: ["largest-contentful-paint", "cumulative-layout-shift"],
      },
    });
    if (lhr.runtimeError) return { error: lhr.runtimeError.message };
    const lcpMs = lhr.audits["largest-contentful-paint"]?.numericValue;
    const cls = lhr.audits["cumulative-layout-shift"]?.numericValue;
    if (!Number.isFinite(lcpMs) || !Number.isFinite(cls)) return { error: "Missing LCP or CLS measurement" };
    return { lcpMs, cls };
  } catch (error) {
    return { error: error.message };
  }
}

function metricText(sample) {
  if (sample.error) return "Error: " + sample.error;
  return sample.lcpMs.toFixed(1) + " ms LCP, " + sample.cls.toFixed(4) + " CLS";
}

async function main() {
  const settings = config.lighthouse;
  const server = await serveBuild(dist);
  const results = [];
  let browser;
  try {
    console.log("Lighthouse mobile profile: " + settings.profile);
    for (const { name, representative } of config.routes) {
      if (routeClass(representative)?.name !== name) {
        throw new Error(representative + " does not match Lighthouse route class " + name);
      }
      if (!server.pages.has(representative)) {
        console.log("Skipping " + name + " " + representative + " (page not built yet)");
        results.push({ route: representative, class: name, status: "skipped" });
        continue;
      }

      browser ??= await launch({
        chromePath: chromium.executablePath(),
        chromeFlags: [
          "--headless=new",
          ...(process.platform === "linux" && process.env.GITHUB_ACTIONS ? ["--no-sandbox"] : []),
        ],
      });
      const runs = [];
      for (let index = 0; index < settings.runs; index += 1) {
        const run = await sample(server.origin + representative, browser.port, settings);
        runs.push(run);
        console.log(representative + " run " + (index + 1) + " of " + settings.runs + ": " + metricText(run));
      }

      const measured = runs.every((run) => !run.error) ? {
        lcpMs: median(runs.map((run) => run.lcpMs)),
        cls: median(runs.map((run) => run.cls)),
      } : null;
      const passed = measured && measured.lcpMs <= settings.lcpMaxMs && measured.cls < settings.clsBelow;
      const status = passed ? "pass" : "fail";
      const limit = "LCP ≤ " + settings.lcpMaxMs + " ms, CLS < " + settings.clsBelow;
      console.log(representative + " median: " + (measured ? metricText(measured) : "unavailable") +
        " (" + limit + ") " + status.toUpperCase());
      results.push({ route: representative, class: name, status, median: measured, runs });
    }
  } finally {
    try {
      if (browser) await browser.kill();
    } finally {
      await server.close();
    }
  }

  const reportDir = new URL("../dist-report/", import.meta.url);
  await mkdir(reportDir, { recursive: true });
  await writeFile(new URL("lighthouse.json", reportDir), JSON.stringify({ ...settings, results }, null, 2) + "\n");
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      "## Lighthouse",
      "",
      settings.profile + ". LCP ≤ " + settings.lcpMaxMs + " ms, CLS < " + settings.clsBelow + ".",
      "",
      ...results.map(({ route, status, median, runs }) => {
        if (status === "skipped") return "- " + route + " skipped (page not built yet)";
        const values = runs.map(metricText).join(" / ");
        return "- " + route + " " + status + ". Median " + (median ? metricText(median) : "unavailable") +
          ". Runs " + values.replace(/[&<>]/g, (char) => "&#" + char.charCodeAt(0) + ";");
      }),
      "",
    ];
    await appendFile(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"));
  }
  if (!results.some(({ status }) => status === "pass")) process.exitCode = 1;
  if (results.some(({ status }) => status === "fail")) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
