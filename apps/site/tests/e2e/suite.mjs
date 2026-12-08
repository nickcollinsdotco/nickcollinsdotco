import { availableParallelism } from "node:os";
import { chromium } from "playwright";
import { readBuild } from "../../scripts/budgets.mjs";
import { serveBuild } from "../../scripts/lighthouse.mjs";
import { axe, keyboard, notFound, smoke, touch } from "./browser.mjs";
import { recorder } from "./record.mjs";
import { checkIndexing, checkLinks, parsePage, readContent } from "./static.mjs";

/** Runs every check against a build. `only` limits the browser checks to some routes, for debugging. */
export async function runSuite({ dist, contentDir, redirectMap, only, headed = false, log = () => {} }) {
  const started = Date.now();
  const { files, pages, errors } = await readBuild(dist);
  if (errors.length) throw new Error(errors.join("\n"));
  const record = recorder();
  const productionOrigin = redirectMap.canonicalHost;

  const parsed = new Map();
  for (const [route, path] of pages) parsed.set(route, await parsePage(files.get(path)));
  const external = checkLinks({ record, parsed, files, pages, redirectMap });
  await checkIndexing({ record, parsed, files, content: await readContent(contentDir), origin: productionOrigin });
  record.on("/404").expect("smoke:not-found-page", pages.has("/404"), "", "no 404 page built");

  const server = await serveBuild(dist);
  const browser = await chromium.launch({ headless: !headed }).catch(async (error) => {
    await server.close();
    throw error;
  });
  const routes = only ?? [...pages.keys()];
  const titles = new Map();
  try {
    const queue = [...routes];
    const worker = async () => {
      for (let route = queue.shift(); route !== undefined; route = queue.shift()) {
        const began = Date.now();
        const options = { browser, origin: server.origin, route, record, productionOrigin };
        // One broken check must not hide the others.
        for (const check of [smoke, axe, keyboard, touch]) {
          try {
            const info = await check(options);
            if (info?.title) titles.set(route, info.title);
          } catch (error) {
            const kind = check.name;
            record.on(route).expect(kind + ":crashed", false, "", error.message.split("\n")[0].replaceAll(server.origin, ""));
          }
        }
        log(route + " " + ((Date.now() - began) / 1000).toFixed(1) + " s");
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker));
    await notFound({ browser, origin: server.origin, record });
  } finally {
    await browser.close();
    await server.close();
  }

  for (const [route, title] of titles) {
    const twins = [...titles].filter(([other, value]) => other !== route && value === title).map(([other]) => other);
    record.on(route).expect("smoke:unique-title", twins.length === 0, "title", "same as " + twins.join(", "));
  }

  const order = (a, b) => (a.page + a.id + a.selector).localeCompare(b.page + b.id + b.selector);
  return {
    pages: routes,
    counts: record.counts,
    failures: record.failures().sort(order),
    external,
    durationMs: Date.now() - started,
  };
}
