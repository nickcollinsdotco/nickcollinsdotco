import { createReadStream } from "node:fs";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import { contentType } from "mime-types";
import { chromium } from "playwright";
import { config, dist, normalisePath, pageRoute, readBuild, routeClass } from "./budgets.mjs";

export async function serveBuild(directory) {
  const { files, pages, errors } = await readBuild(directory);
  if (errors.length) throw new Error(errors.join("\n"));
  const server = createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }

    let path;
    let search;
    try {
      const url = new URL(request.url, "http://localhost");
      path = normalisePath(url.pathname);
      search = url.search;
    } catch {
      response.writeHead(400).end();
      return;
    }

    const route = path.endsWith("/") ? path.slice(0, -1) : pageRoute(path);
    if (route !== "/404" && route !== path && pages.has(route)) {
      response.writeHead(path.endsWith("/") ? 308 : 307, { Location: route + search }).end();
      return;
    }

    const asset = route !== "/404" && (pages.get(path) ?? path);
    const found = files.has(asset);
    const file = files.get(found ? asset : pages.get("/404"));
    response.writeHead(found ? 200 : 404, {
      "Content-Type": contentType(file ? extname(file) : ".txt") || "application/octet-stream",
      "Cache-Control": "no-store",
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
