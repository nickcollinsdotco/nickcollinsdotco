// Checks that need a rendered page: smoke, axe, keyboard and touch.
import { AxeBuilder } from "@axe-core/playwright";

export const VIEWPORTS = [
  { name: "390", width: 390, height: 844 },
  { name: "1440", width: 1440, height: 900 },
];
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
// colorScheme is the system preference; theme is data-theme on <html>, which must win over it.
const AXE_VARIANTS = [
  { name: "light", colorScheme: "light" },
  { name: "dark", colorScheme: "dark" },
  { name: "data-theme light", colorScheme: "dark", theme: "light" },
  { name: "data-theme dark", colorScheme: "light", theme: "dark" },
  { name: "reduced motion", colorScheme: "light", reducedMotion: "reduce" },
];
const CONTROLS = "a[href], area[href], button, input:not([type=hidden]), select, textarea, summary, " +
  "video[controls], audio[controls], iframe, [role=button], [tabindex], [contenteditable]";

/** Runs in the page: a short structural selector. Never includes page text. */
function installHelpers() {
  window.e2eSelector = (element) => {
    const parts = [];
    for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
      if (node.id) {
        parts.unshift("#" + CSS.escape(node.id));
        break;
      }
      const twins = [...(node.parentElement?.children ?? [])].filter((other) => other.localName === node.localName);
      parts.unshift(node.localName + (twins.length > 1 ? ":nth-of-type(" + (twins.indexOf(node) + 1) + ")" : ""));
    }
    return parts.join(" > ");
  };
}

/** A context that can reach the local server and nothing else. */
export async function openContext(browser, origin, options) {
  const context = await browser.newContext({ serviceWorkers: "block", ...options });
  context.setDefaultTimeout(15_000);
  const blocked = new Set();
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    blocked.add(url.origin);
    return route.abort("blockedbyclient");
  });
  await context.addInitScript(installHelpers);
  return { context, blocked };
}

const openDetails = (page) => page.evaluate(() => {
  for (const details of document.querySelectorAll("details")) {
    details.removeAttribute("name");
    details.open = true;
  }
  return document.querySelectorAll("details").length;
});

const settle = (page) => page.evaluate(() => {
  for (const animation of document.getAnimations()) {
    try {
      animation.finish();
    } catch {
      // Infinite animations cannot be finished.
    }
  }
});

export async function smoke({ browser, origin, route, record, productionOrigin }) {
  const info = {};
  for (const viewport of VIEWPORTS) {
    const { expect } = record.on(route, viewport.name);
    const { context, blocked } = await openContext(browser, origin, { viewport });
    try {
      const page = await context.newPage();
      const url = origin + route;
      const errors = [];
      page.on("pageerror", (error) => errors.push(["smoke:page-error", error.message]));
      page.on("console", (message) => {
        if (message.type() !== "error") return;
        // The not-found document itself logs a 404. External requests are reported separately.
        if (route === "/404" && message.location().url === url) return;
        if (/ERR_BLOCKED_BY_CLIENT/.test(message.text())) return;
        errors.push(["smoke:console-error", message.text()]);
      });
      page.on("requestfailed", (request) => {
        const text = request.failure()?.errorText ?? "";
        if (!/ERR_BLOCKED_BY_CLIENT|ERR_ABORTED/.test(text)) errors.push(["smoke:failed-request", request.url() + " " + text]);
      });
      page.on("response", (response) => {
        if (response.status() >= 400 && response.url() !== url) {
          errors.push(["smoke:failed-request", response.url() + " " + response.status()]);
        }
      });

      const response = await page.goto(url);
      const expected = route === "/404" ? 404 : 200;
      expect("smoke:status", response?.status() === expected, "", "expected " + expected + ", got " + response?.status());
      await page.evaluate(async () => {
        for (const image of document.images) image.loading = "eager";
        await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
      });
      await page.waitForLoadState("networkidle");

      const facts = await page.evaluate(() => ({
        h1: document.querySelectorAll("h1").length,
        title: document.title.trim(),
        lang: document.documentElement.lang.trim(),
        main: document.querySelectorAll("main, [role=main]").length,
        canonical: [...document.querySelectorAll('link[rel="canonical"]')].map((link) => link.getAttribute("href")),
      }));
      info.title = facts.title;
      expect("smoke:one-h1", facts.h1 === 1, "h1", "found " + facts.h1);
      expect("smoke:title", facts.title !== "", "title");
      expect("smoke:lang", facts.lang !== "", "html");
      expect("smoke:main", facts.main === 1, "main", "found " + facts.main);
      const canonical = productionOrigin + route;
      expect("smoke:canonical", facts.canonical.length === 1 && facts.canonical[0] === canonical,
        'link[rel="canonical"]', "expected " + canonical + ", got " + (facts.canonical.join(", ") || "none"));

      if (viewport.width === 390) {
        for (const state of ["closed", "open"]) {
          if (state === "open" && !(await openDetails(page))) break;
          const wide = await page.evaluate(() => {
            const root = document.documentElement;
            if (root.scrollWidth <= root.clientWidth) return null;
            const culprit = [...document.body.querySelectorAll("*")]
              .find((element) => element.getBoundingClientRect().right > root.clientWidth + 1);
            return { by: root.scrollWidth - root.clientWidth, selector: culprit ? window.e2eSelector(culprit) : "html" };
          });
          expect("smoke:horizontal-scroll", !wide, wide?.selector, wide ? wide.by + "px with details " + state : "");
        }
      }

      expect("smoke:external-request", blocked.size === 0, "", [...blocked].join(", "));
      for (const id of ["smoke:page-error", "smoke:console-error", "smoke:failed-request"]) {
        const found = errors.filter(([kind]) => kind === id).map(([, detail]) => detail.replaceAll(origin, "").slice(0, 200));
        expect(id, found.length === 0, "", [...new Set(found)].slice(0, 5).join("; "));
      }
    } finally {
      await context.close();
    }
  }
  return info;
}

export async function notFound({ browser, origin, record }) {
  const { context } = await openContext(browser, origin, {});
  try {
    const page = await context.newPage();
    await page.goto(origin + "/404");
    const heading = await page.locator("h1").allTextContents();
    const stem = "/e2e-missing-" + Math.random().toString(36).slice(2, 10);
    for (const path of [stem, "/projects" + stem]) {
      const response = await page.goto(origin + path);
      const served = await page.locator("h1").allTextContents();
      const { expect } = record.on("/404");
      expect("smoke:unknown-path", response?.status() === 404, path.replace(/-[a-z0-9]+$/, ""), "status " + response?.status());
      expect("smoke:unknown-path", heading.length > 0 && served.join() === heading.join(), "h1", "not the 404 page");
    }
  } finally {
    await context.close();
  }
}

export async function axe({ browser, origin, route, record }) {
  for (const viewport of VIEWPORTS) {
    const { context } = await openContext(browser, origin, { viewport });
    try {
      const page = await context.newPage();
      for (const variant of AXE_VARIANTS) {
        await page.emulateMedia({ colorScheme: variant.colorScheme, reducedMotion: variant.reducedMotion ?? "no-preference" });
        await page.goto(origin + route);
        if (variant.theme) {
          await page.evaluate((theme) => document.documentElement.setAttribute("data-theme", theme), variant.theme);
        }
        for (const state of ["closed", "open"]) {
          if (state === "open" && !(await openDetails(page))) break;
          await settle(page);
          const name = viewport.name + " " + variant.name + (state === "open" ? ", details open" : "");
          const { expect } = record.on(route, name);
          const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
          for (const _ of results.passes) expect("axe:pass", true);
          for (const violation of results.violations) {
            for (const node of violation.nodes) expect("axe:" + violation.id, false, node.target.flat().join(" "), violation.impact);
          }
        }
      }
    } finally {
      await context.close();
    }
  }
}

const styleOf = () => {
  const element = document.activeElement;
  const style = getComputedStyle(element);
  return {
    outline: [style.outlineStyle, style.outlineWidth, style.outlineColor].join(" "),
    outlineShows: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 &&
      !/(?:rgba\(.*,\s*0\)|\/\s*0\))$|^transparent$/.test(style.outlineColor),
    shadow: style.boxShadow,
  };
};

async function tabOrder(page, route, record, viewport) {
  const { expect } = record.on(route, viewport);
  const expected = await page.evaluate((query) => {
    const radios = new Set();
    const list = [...document.querySelectorAll(query)].filter((element) => {
      if (element.tabIndex < 0 || element.matches(":disabled") || element.closest("[inert]")) return false;
      if (!element.checkVisibility({ visibilityProperty: true })) return false;
      if (element.type !== "radio" || !element.name) return true;
      const group = [...document.querySelectorAll('input[type=radio][name="' + CSS.escape(element.name) + '"]')];
      const stop = group.find((radio) => radio.checked) ?? group[0];
      return element === stop && !radios.has(element.name) && radios.add(element.name);
    });
    window.e2eStops = list;
    window.e2eResting = new Map(list.map((element) => {
      const style = getComputedStyle(element);
      return [element, {
        outline: [style.outlineStyle, style.outlineWidth, style.outlineColor].join(" "),
        shadow: style.boxShadow,
      }];
    }));
    return list.map((element) => ({ selector: window.e2eSelector(element), positive: element.tabIndex > 0 }));
  }, CONTROLS);

  for (const { selector, positive } of expected) expect("keyboard:positive-tabindex", !positive, selector);

  const reached = new Set();
  let previous = -1;
  let last;
  let repeats = 0;
  let trapped = "";
  let left = false;
  for (let step = 0; step < expected.length * 15 + 20; step += 1) {
    await page.keyboard.press("Tab");
    await settle(page);
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body || element === document.documentElement) return null;
      return { index: window.e2eStops.indexOf(element), selector: window.e2eSelector(element) };
    });
    if (!focus) {
      left = true;
      break;
    }
    // Media controls live in a shadow tree: several stops share one host element.
    if (focus.selector === last) {
      repeats += 1;
      if (repeats > 15) {
        trapped = focus.selector;
        break;
      }
      continue;
    }
    last = focus.selector;
    repeats = 0;
    if (focus.index >= 0) {
      if (reached.has(focus.index)) {
        // Wrapping to the first stop is leaving the page; anything else is a loop.
        if (focus.index === 0 && reached.size === expected.length) left = true;
        else trapped = focus.selector;
        break;
      }
      reached.add(focus.index);
      expect("keyboard:dom-order", focus.index > previous, focus.selector);
      previous = focus.index;
    }

    const state = await page.evaluate(styleOf);
    const resting = await page.evaluate(() => window.e2eResting.get(document.activeElement));
    const outline = state.outlineShows && state.outline !== resting?.outline;
    const shadow = state.shadow !== "none" && state.shadow !== (resting?.shadow ?? "none");
    expect("keyboard:focus-visible", outline || shadow, focus.selector, "no outline or box-shadow change");

    const seen = await page.evaluate(() => {
      const element = document.activeElement;
      return [...element.getClientRects()].some((rect) => {
        if (rect.width < 1 || rect.height < 1) return false;
        const xs = [rect.left + 2, rect.left + rect.width / 2, rect.right - 2];
        const ys = [rect.top + 2, rect.top + rect.height / 2, rect.bottom - 2];
        return xs.some((x) => ys.some((y) => {
          const hit = document.elementFromPoint(x, y);
          return hit && (element === hit || element.contains(hit));
        }));
      });
    });
    expect("keyboard:obscured", seen, focus.selector, "off-screen or covered when focused");
  }

  expect("keyboard:trap", !trapped && (left || expected.length === 0), trapped, "focus never left the page");
  for (const [index, { selector }] of expected.entries()) {
    expect("keyboard:unreachable", reached.has(index), selector);
  }
}

async function skipLink(page, route, record, viewport) {
  const { expect } = record.on(route, viewport);
  const skip = await page.evaluate((query) => {
    const main = document.querySelector("main, [role=main]");
    const first = [...document.querySelectorAll(query)]
      .find((element) => element.tabIndex >= 0 && element.checkVisibility({ visibilityProperty: true }));
    const link = [...document.querySelectorAll('a[href^="#"]')].find((a) => {
      const id = a.getAttribute("href").slice(1);
      return (main && id && id === main.id) || /skip/i.test(a.textContent);
    });
    if (!link) return null;
    window.e2eSkip = link;
    return { first: link === first, selector: window.e2eSelector(link) };
  }, CONTROLS);
  if (!expect("keyboard:skip-link", skip, "body", "no skip link")) return;
  expect("keyboard:skip-link-first", skip.first, skip.selector);
  await page.evaluate(() => window.e2eSkip.focus());
  await page.keyboard.press("Enter");
  const moved = await page.evaluate(() => document.activeElement === document.querySelector("main, [role=main]"));
  expect("keyboard:skip-link-target", moved, skip.selector, 'focus did not move to <main> (does it need tabindex="-1"?)');
}

async function nativeControls(page, route, record, viewport) {
  const { expect } = record.on(route, viewport);

  const summaries = page.locator("details > summary:first-of-type");
  for (let index = 0; index < await summaries.count(); index += 1) {
    const summary = summaries.nth(index);
    const selector = await summary.evaluate((element) => {
      for (let node = element.parentElement.parentElement; node; node = node.parentElement) {
        if (node.localName === "details") node.open = true;
      }
      return window.e2eSelector(element);
    });
    if (!(await summary.isVisible())) continue;
    for (const key of ["Enter", "Space"]) {
      const before = await summary.evaluate((element) => element.parentElement.open);
      await summary.focus();
      await page.keyboard.press(key);
      const after = await summary.evaluate((element) => element.parentElement.open);
      expect("keyboard:details-toggle", before !== after, selector, key + " did not toggle");
    }
  }

  await openDetails(page);
  const ranges = page.locator("input[type=range]");
  for (let index = 0; index < await ranges.count(); index += 1) {
    const range = ranges.nth(index);
    // Hidden where the comparison is unsupported.
    if (!(await range.isVisible()) || await range.isDisabled()) continue;
    const selector = await range.evaluate((element) => window.e2eSelector(element));
    await range.focus();
    const start = await range.inputValue();
    await page.keyboard.press("ArrowRight");
    let moved = await range.inputValue();
    if (moved === start) {
      await page.keyboard.press("ArrowLeft");
      moved = await range.inputValue();
    }
    expect("keyboard:range-arrows", moved !== start, selector);
  }

  const videos = await page.evaluate(() => [...document.querySelectorAll("video")].map((video) => ({
    selector: window.e2eSelector(video),
    ok: {
      controls: video.hasAttribute("controls"),
      poster: Boolean(video.getAttribute("poster")?.trim()),
      "no-autoplay": !video.hasAttribute("autoplay"),
      "preload-none": video.getAttribute("preload") === "none",
    },
  })));
  for (const video of videos) {
    for (const [rule, ok] of Object.entries(video.ok)) expect("keyboard:video-" + rule, ok, video.selector);
  }
}

export async function keyboard({ browser, origin, route, record }) {
  for (const viewport of VIEWPORTS) {
    const { context } = await openContext(browser, origin, { viewport, reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      const fresh = async () => {
        await page.goto(origin + route);
        await openDetails(page);
      };
      await fresh();
      await tabOrder(page, route, record, viewport.name);
      await fresh();
      await skipLink(page, route, record, viewport.name);
      await page.goto(origin + route);
      await nativeControls(page, route, record, viewport.name);
    } finally {
      await context.close();
    }
  }
}

export async function touch({ browser, origin, route, record }) {
  const { context } = await openContext(browser, origin, { viewport: VIEWPORTS[0], hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto(origin + route);
    await openDetails(page);
    const targets = await page.evaluate((query) => [...document.querySelectorAll(query)].flatMap((element) => {
      if (element.matches(":disabled") || element.closest("[inert]")) return [];
      if (element.getAttribute("tabindex") === "-1" && !element.matches("a, button, input, select, textarea")) return [];
      if (!element.checkVisibility({ visibilityProperty: true })) return [];
      // An inline link around an image is as big as the image.
      const rects = [element, ...element.querySelectorAll("*")].map((node) => node.getBoundingClientRect());
      const width = Math.max(...rects.map((rect) => rect.width));
      const height = Math.max(...rects.map((rect) => rect.height));
      const box = element.getBoundingClientRect();
      // Visually hidden until focused (a skip link, say): not a touch target.
      if ((width <= 1 && height <= 1) || box.right + scrollX <= 0 || box.bottom + scrollY <= 0) return [];

      // WCAG 2.5.8 inline exception: the target sits in a sentence.
      let inline = false;
      if (getComputedStyle(element).display === "inline") {
        let block = element.parentElement;
        while (block && getComputedStyle(block).display === "inline") block = block.parentElement;
        // Text counts only when it shares the target's line box, not when it sits in a sibling block.
        const sameLine = (node) => {
          while (node !== block && getComputedStyle(node).display === "inline") node = node.parentElement;
          return node === block;
        };
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        while (!inline && walker.nextNode()) {
          const parent = walker.currentNode.parentElement;
          inline = !parent.closest("a, button, summary, script, style") && /[\p{L}\p{N}]/u.test(walker.currentNode.data) &&
            sameLine(parent);
        }
      }
      return [{ selector: window.e2eSelector(element), width, height, inline }];
    }), CONTROLS);

    const { expect } = record.on(route, "390 touch");
    for (const { selector, width, height, inline } of targets) {
      expect("touch:target-size", inline || (width >= 23.5 && height >= 23.5), selector,
        Math.round(width) + "×" + Math.round(height) + " px, needs 24×24");
    }
  } finally {
    await context.close();
  }
}
