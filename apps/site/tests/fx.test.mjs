import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { checkBudgets } from "../scripts/budgets.mjs";

const script = '<script defer src="/fx/bg-fx.js"></script>';
const source = await readFile(new URL("../public/fx/bg-fx.js", import.meta.url), "utf8");

test("only one classic deferred hero on / is exempt, and its imports are still checked", async t => {
  const root = await mkdtemp(join(tmpdir(), "site-fx-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "fx"));
  const home = join(root, "index.html");
  const effect = join(root, "fx/bg-fx.js");
  await writeFile(home, script);
  assert.match((await checkBudgets(root)).pages[0].errors.join(), /missing script/);

  await writeFile(effect, source);
  const report = await checkBudgets(root);
  assert.ok(report.passed);
  assert.equal(report.pages[0].brotliBytes, 0);
  await writeFile(effect, 'import("/extra.js")');
  assert.match((await checkBudgets(root)).pages[0].errors.join(), /missing script/);
  await writeFile(effect, source);

  for (const html of [
    script + script, script.replace(" defer", ""), script.replace("defer", "defer async"),
    script.replace("defer", 'defer type="module"'), script.replace("bg-fx.js", "bg-fx.js?x"),
    script.replace("bg-fx", "tune"), '<iframe srcdoc=\'' + script + '\'></iframe>',
    '<link rel="preload" as="script" href="/fx/bg-fx.js">',
    '<link rel="preload" as="image" href="/fx/other.webp">',
    '<script>import("/fx/bg-fx.js")</script>',
  ]) {
    await writeFile(home, html);
    assert.match((await checkBudgets(root)).pages[0].errors.join(), /eagerly references/, html);
  }
  await writeFile(home, script);
  await writeFile(join(root, "about.html"), script);
  assert.equal((await checkBudgets(root)).passed, false);
});

// Exercise the unbundled script without a browser or GPU in the unit test job.
function load({ search = "", webgl = true, mobile = false } = {}) {
  const scripts = [], images = [], timers = [], events = new Map();
  runInNewContext(source, {
    location: { search }, URLSearchParams,
    window: { WebGL2RenderingContext: webgl },
    document: {
      currentScript: { src: "https://example.org/fx/bg-fx.js" },
      head: { append: script => scripts.push(script.src) },
      querySelector: selector => selector === ".stage" ? { querySelector: () => ({}), addEventListener() {} } : null,
      createElement: () => ({ dataset: {}, addEventListener() {}, getContext: () => null }),
    },
    matchMedia: query => ({ matches: mobile && query === "(max-width:700px)" }),
    addEventListener: (event, fn) => events.set(event, fn),
    removeEventListener: event => events.delete(event),
    setTimeout: (fn, delay) => timers.push({ fn, delay }),
    Image: class {
      decode() {
        images.push(this.src);
        return new Promise(() => {});
      }
    },
  });
  return { scripts, timers, images, events };
}

test("no WebGL2 leaves the CSS fallback alone and only ?tune requests the panel", () => {
  const fallback = load({ webgl: false, search: "?retune" });
  assert.deepEqual(fallback.scripts, []);
  assert.equal(fallback.events.size, 0);
  assert.equal(fallback.timers.length, 0);
  assert.deepEqual(load({ webgl: false, search: "?tune" }).scripts, ["https://example.org/fx/tune.js"]);
});

test("interaction and the five-second timer start exactly one decode at the matching breakpoint", () => {
  for (const mobile of [false, true]) {
    const { events, timers, images, scripts } = load({ mobile });
    assert.deepEqual(scripts, []);
    assert.deepEqual(images, []);
    assert.equal(timers[0].delay, 5000);
    assert.deepEqual([...events.keys()], ["pointermove", "pointerdown", "wheel", "scroll", "keydown"]);
    if (mobile) events.get("pointerdown")();
    timers[0].fn();
    assert.equal(events.size, 0);
    assert.deepEqual(images, ["https://example.org/fx/bg-" + (mobile ? "portrait" : "2560") + ".webp"]);
  }
});
