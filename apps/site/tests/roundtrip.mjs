import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdir, readFile, readdir, rm, rmdir, writeFile } from "node:fs/promises";
import net from "node:net";
import { basename, dirname, join, relative } from "node:path";
import { chromium } from "playwright";
import { astro, build, built, content, git, pathsFrom, site } from "./support.mjs";

const orbitalFile = "projects/orbital/index.mdx";
const cardFile = "projects/steelhat-studio/index.mdx";
const labFile = "labs/fixture-lab/index.mdx";
const labPoster = "labs/fixture-lab/poster/src.png";
const uploadFile = "projects/orbital/roundtrip-upload.png";
const editorImage = "projects/orbital/field-editor.png";
const fixtures = join(site, "tests/fixtures");
const baseline = await readFile(join(fixtures, orbitalFile), "utf8");
const fixtureCard = join(content, "projects/steelhat-studio/thumbnail/src.png");
const projectUrl = "collection/projects/item/orbital";
const contentGitPath = (file) => `src/content/${file}`;

async function clean() {
  assert.equal(await git("diff", "--name-only", "--", "src/content"), "", "Commit or stage content edits first");
  assert.equal(await git("ls-files", "--others", "--exclude-standard", "--", "src/content"), "", "Track content files first");
}

await clean();

const socket = net.createServer();
socket.listen(0, "127.0.0.1");
await once(socket, "listening");
const { port } = socket.address();
await new Promise((resolve) => socket.close(resolve));
const url = `http://127.0.0.1:${port}`;
const dev = spawn(process.execPath, [astro, "dev", "--host", "127.0.0.1", "--port", String(port)], {
  cwd: site,
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", NO_COLOR: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
let browser;

async function start() {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Astro dev did not start\n${logs}`)), 30000);
    const collect = (chunk) => {
      logs = (logs + chunk).slice(-20000);
      if (logs.includes(url + "/")) {
        clearTimeout(timer);
        resolve();
      }
    };
    dev.stdout.on("data", collect);
    dev.stderr.on("data", collect);
    dev.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Astro dev exited with ${code}\n${logs}`));
    });
    dev.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

async function restoreAfter(files, check) {
  const snapshot = await Promise.all(files.map(async (file) => {
    const path = join(content, file);
    const bytes = await readFile(path).catch((error) => {
      if (error.code !== "ENOENT") throw error;
      return null;
    });
    return { path, bytes };
  }));
  try {
    await check();
  } finally {
    for (const { path, bytes } of snapshot) {
      if (bytes) await writeFile(path, bytes);
      else await rm(path, { force: true });
    }
  }
}

function button(scope, name) {
  return scope.getByRole("button", { name, exact: true });
}

function textbox(scope, name) {
  return scope.getByRole("textbox", { name, exact: true });
}

async function open(page, path) {
  await page.goto(`${url}/keystatic/${path}`);
  await button(page, "Save").waitFor();
}

function editorBlock(page, label) {
  return textbox(page, "Body").locator(".ProseMirror-blockParent").filter({
    has: page.locator(":scope > [data-ignore-content]").getByText(label, { exact: true }),
  });
}

async function upload(page, area, path, name) {
  const remove = button(area, "Remove");
  if (await remove.isVisible()) await remove.click();
  // Keystatic appends its hidden picker to the document, outside the dialog.
  const inputs = page.locator('input[type="file"]');
  const count = await inputs.count();
  await button(area, "Choose file").click();
  await inputs.nth(count).setInputFiles(name
    ? { name, mimeType: "image/png", buffer: await readFile(path) }
    : path);
  await remove.waitFor();
}

async function save(page) {
  await page.getByText("Unsaved", { exact: true }).waitFor();
  const response = page.waitForResponse((response) =>
    response.request().method() === "POST" && new URL(response.url()).pathname === "/api/keystatic/update");
  await button(page, "Save").click();
  assert.ok((await response).ok(), "Keystatic save failed");
  await page.getByText("Unsaved", { exact: true }).waitFor({ state: "hidden" });
}

async function assertDiff(file, expected) {
  const diff = await git("diff", "--no-index", "--no-ext-diff", "-U0", "--", join(fixtures, file), join(content, file)).catch((error) => {
    if (error.code === 1) return error.stdout;
    throw error;
  });
  const lines = diff.split("\n").filter((line) => /^[+-](?![+-])/.test(line));
  assert.deepEqual(lines, expected, diff);
  console.log(lines.join("\n"));
}

function replacement(before, after) {
  const line = baseline.split("\n").find((value) => value.includes(before));
  assert.ok(line, before);
  return ["-" + line, "+" + line.replace(before, after)];
}

function galleryCaptions(html) {
  const gallery = html.match(/<div class="gallery"[^>]*>(.*?)<\/div>/s)?.[1];
  assert.ok(gallery, "Built gallery missing");
  return [...gallery.matchAll(/<figcaption>(.*?)<\/figcaption>/gs)].map(([, caption]) => caption);
}

function videoPoster(html) {
  return html.match(/<video[^>]*\bposter="([^"]+)"/)?.[1];
}

async function rowAdd(page, values) {
  await button(page.getByRole("main"), "Add").click();
  const dialog = page.getByRole("dialog", { name: "Add item" });
  for (const [label, value] of Object.entries(values)) await textbox(dialog, label).fill(value);
  await button(dialog, "Add").click();
  await dialog.waitFor({ state: "hidden" });
}

async function rowEdit(page, match) {
  const row = page.getByRole("row", { name: match, exact: true });
  await row.dblclick();
  const dialog = page.getByRole("dialog", { name: "Edit item" });
  await dialog.waitFor();
  return dialog;
}

async function rowMove(page, item, first) {
  const handle = button(page, `Drag ${item}`);
  const firstRow = page.getByRole("row", { name: first, exact: true });
  await handle.dragTo(firstRow, { targetPosition: { x: 60, y: 1 } });
  await button(page.getByRole("grid").getByRole("row").first(), `Drag ${item}`).waitFor();
}

async function items(file) {
  return JSON.parse(await readFile(join(content, file), "utf8")).items;
}

async function noOpSave(page, path, file) {
  await git("checkout-index", "--force", "--", contentGitPath(file));
  await restoreAfter([file], async () => {
    const expected = await readFile(join(content, file));
    assert.ok(!expected.includes(13), `${file} must use LF after checkout-index`);
    await open(page, path);
    await button(page, "Copy entry").click();
    const encoded = await page.evaluate(async () => {
      const [item] = window.roundtripClipboard;
      const html = await (await item.getType("text/html")).text();
      return new DOMParser().parseFromString(html, "text/html").querySelector("pre").dataset.keystaticEntry;
    });
    const { files } = JSON.parse(encoded);
    assert.equal(Buffer.from(Object.values(files)[0], "base64url").toString("utf8"), expected.toString("utf8"));
    await button(page, "Save").click();
    await page.getByText("Unsaved", { exact: true }).waitFor({ state: "hidden" });
    assert.deepEqual(await readFile(join(content, file)), expected);
    assert.equal(await git("diff", "--", contentGitPath(file)), "");
  });
  console.log(`No-op save after tracked checkout: ${file}`);
}

async function noOpChecks(page) {
  const slugs = (await readdir(join(content, "projects"))).sort();
  for (const [path, file] of [
    ...slugs.map((slug) => [`collection/projects/item/${slug}`, `projects/${slug}/index.mdx`]),
    ["collection/labs/item/fixture-lab", labFile],
    ["singleton/site", "site.json"],
    ["singleton/experience", "experience.json"],
    ["singleton/stack", "stack.json"],
    ["singleton/sideProjects", "side-projects.json"],
    ["singleton/stealthProjects", "stealth-projects.json"],
    [playgroundUrl, playgroundFile],
  ]) {
    await noOpSave(page, path, file);
  }
}

async function withFixtures(check) {
  const files = (await pathsFrom(fixtures)).map((path) => relative(fixtures, path));
  await restoreAfter(files, async () => {
    for (const file of files) {
      await mkdir(dirname(join(content, file)), { recursive: true });
      await copyFile(join(fixtures, file), join(content, file));
    }
    await check();
  });
}

async function orbitalChecks(page) {
  const gallery = editorBlock(page, "Gallery");
  const entryCaption = "CMS entry list showing bulk content management with market defaults and inherited fields applied at scale, enabling fast localisation and controlled publishing.";
  const editorCaption = "CMS field editor view.";
  await build();
  const initialHtml = await built("projects/orbital.html");
  const initialGallery = galleryCaptions(initialHtml);

  await restoreAfter([orbitalFile], async () => {
    const caption = "Gallery caption edited in the fixture.";
    await open(page, projectUrl);
    await button(gallery, "Edit").first().click();
    const dialog = page.getByRole("dialog", { name: "Edit Figure" });
    await textbox(dialog, "Caption").fill(caption);
    await button(dialog, "Done").click();
    await save(page);
    await assertDiff(orbitalFile, replacement(entryCaption, caption));
    await build();
    assert.deepEqual(galleryCaptions(await built("projects/orbital.html")), [caption, ...initialGallery.slice(1)]);
  });

  await restoreAfter([orbitalFile, uploadFile], async () => {
    await open(page, projectUrl);
    await button(gallery, "Insert").click();
    await button(gallery, "Edit").last().click();
    const dialog = page.getByRole("dialog", { name: "Edit Figure" });
    await upload(page, dialog, fixtureCard, basename(uploadFile));
    await textbox(dialog, "Alternative text").fill("Fixture upload");
    await textbox(dialog, "Caption").fill("Gallery upload fixture.");
    await button(dialog, "Done").click();
    await save(page);
    await assertDiff(orbitalFile, [
      "+",
      `+      <Figure src="/${contentGitPath(uploadFile)}" alt="Fixture upload" caption="Gallery upload fixture." />`,
    ]);
    assert.deepEqual(await readFile(join(content, uploadFile)), await readFile(fixtureCard));
    await build();
    const html = await built("projects/orbital.html");
    assert.deepEqual(galleryCaptions(html), [...initialGallery, "Gallery upload fixture."]);
    const src = html.match(/<img[^>]*src="([^"]+)"[^>]*alt="Fixture upload"/)?.[1];
    assert.match(src, /^\/_astro\/.*\.webp$/);
    assert.ok((await readFile(join(site, "dist", src))).length > 0);
  });

  await restoreAfter([orbitalFile], async () => {
    await open(page, projectUrl);
    await button(editorBlock(page, "Video"), "Edit").click();
    const dialog = page.getByRole("dialog", { name: "Edit Video" });
    await upload(page, dialog.getByRole("group", { name: "Poster" }), join(content, editorImage));
    await button(dialog, "Done").click();
    await save(page);
    await assertDiff(orbitalFile, replacement(
      `poster="/${contentGitPath("projects/orbital/thumbnail/src.png")}"`,
      `poster="/${contentGitPath(editorImage)}"`,
    ));
    await build();
    const poster = videoPoster(await built("projects/orbital.html"));
    assert.notEqual(poster, videoPoster(initialHtml));
    assert.match(poster, /^\/_astro\/field-editor\..*\.webp$/);
  });

  const otherLab = "labs/roundtrip-lab/index.mdx";
  const otherPoster = "labs/roundtrip-lab/poster/src.png";
  try {
    await restoreAfter([orbitalFile, otherLab, otherPoster], async () => {
      await mkdir(dirname(join(content, otherPoster)), { recursive: true });
      const mdx = (await readFile(join(content, labFile), "utf8"))
        .replace("title: Fixture lab", "title: Alternate fixture lab")
        .replaceAll("fixture-lab", "roundtrip-lab");
      await writeFile(join(content, otherLab), mdx);
      await copyFile(join(content, labPoster), join(content, otherPoster));
      for (const [slug, invalid] of [["roundtrip-lab", false], ["unknown-roundtrip-lab", true]]) {
        await open(page, projectUrl);
        await button(editorBlock(page, "Lab embed"), "Edit").click();
        const dialog = page.getByRole("dialog", { name: "Edit Lab embed" });
        await textbox(dialog, "Lab slug").fill(slug);
        await button(dialog, "Done").click();
        await save(page);
        await assertDiff(orbitalFile, replacement('lab="fixture-lab"', `lab="${slug}"`));
        if (invalid) {
          await build({ fails: /Unknown lab "unknown-roundtrip-lab" in Embed/ });
        } else {
          await build();
          assert.match(await built("projects/orbital.html"), /data-lab="roundtrip-lab".*Alternate fixture lab/s);
        }
      }
    });
  } finally {
    await rmdir(dirname(join(content, otherPoster))).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    await rmdir(dirname(join(content, otherLab))).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }

  await restoreAfter([orbitalFile], async () => {
    await open(page, projectUrl);
    const labels = gallery.getByText("Figure", { exact: true });
    await gallery.scrollIntoViewIfNeeded();
    const unsaved = page.getByText("Unsaved", { exact: true });
    for (let attempt = 0; attempt < 3 && !await unsaved.isVisible(); attempt++) {
      await labels.first().click();
      const start = await labels.first().boundingBox();
      const end = await labels.last().boundingBox();
      const x = start.x + 35;
      await page.mouse.move(x, start.y + start.height / 2);
      await page.mouse.down();
      await page.mouse.move(x, start.y + start.height / 2 + 12, { steps: 4 });
      const dropY = end.y + end.height - 2 + attempt * 5;
      await page.mouse.move(x, dropY, { steps: 12 });
      await page.mouse.move(x + 1, dropY);
      await page.mouse.up();
      await unsaved.waitFor({ timeout: 1500 }).catch((error) => {
        if (error.name !== "TimeoutError") throw error;
      });
    }
    await save(page);
    const edited = await readFile(join(content, orbitalFile), "utf8");
    const pattern = /(?<=<Gallery>\n)[\s\S]*?(?=    <\/Gallery>)/;
    const before = baseline.match(pattern)[0].trimEnd().split("\n\n");
    const after = edited.match(pattern)[0].trimEnd().split("\n\n");
    assert.notDeepEqual(after, before);
    assert.deepEqual([...after].sort(), [...before].sort(), "Only gallery order may change");
    assert.equal(edited.replace(pattern, ""), baseline.replace(pattern, ""));
    await build();
    const rendered = galleryCaptions(await built("projects/orbital.html"));
    assert.ok(rendered.indexOf(entryCaption) > 0 && rendered.includes(editorCaption));
    assert.deepEqual(rendered, after.map((line) => line.match(/caption="([^"]*)"/)[1]));

  });
}

async function stackChecks(page) {
  const file = "stack.json";
  await restoreAfter([file], async () => {
    await open(page, "singleton/stack");
    await rowAdd(page, { ID: "fixture-one", Name: "Fixture one", Order: "1" });
    await rowAdd(page, { ID: "fixture-two", Name: "Fixture two", Order: "2" });
    await save(page);
    await build();
    assert.deepEqual(await items(file), [
      { id: "fixture-one", name: "Fixture one", order: 1 },
      { id: "fixture-two", name: "Fixture two", order: 2 },
    ]);
    assert.deepEqual(Object.keys((await items(file))[0]), ["id", "name", "order"]);

    const dialog = await rowEdit(page, "Fixture two");
    await textbox(dialog, "Note").fill("Edited fixture note.");
    await button(dialog, "Done").click();
    await save(page);
    await build();
    assert.deepEqual(Object.keys((await items(file))[1]), ["id", "name", "note", "order"]);

    await rowMove(page, "Fixture two", "Fixture one");
    await save(page);
    await build();
    assert.deepEqual((await items(file)).map(({ id }) => id), ["fixture-two", "fixture-one"]);
    console.log(await readFile(join(content, file), "utf8"));
  });

  await restoreAfter([file], async () => {
    const row = { id: "fixture", name: "Fixture", order: 1 };
    for (const [rows, fails] of [[[{ name: "Missing ID" }], /top-level string id/], [[row, row], /Duplicate id "fixture"/]]) {
      await writeFile(join(content, file), JSON.stringify({ items: rows }));
      await build({ fails });
    }
  });
}

async function selectOption(page, label, value) {
  await button(page, label).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}

async function labChecks(page) {
  const url = "collection/labs/item/fixture-lab";
  await restoreAfter([labFile], async () => {
    const before = await readFile(join(content, labFile), "utf8");
    await open(page, url);
    await selectOption(page, "url Type", "island");
    await textbox(page, "Target").fill("RoundtripFixture");
    await save(page);
    const changed = await readFile(join(content, labFile), "utf8");
    assert.equal(changed, before.replace("type: url\n  target: https://lab.nickcollins.co/", "type: island\n  target: RoundtripFixture"));
    assert.match(changed, /\ndate: 2026-12-08\n/);
    await build();
    assert.match(await built("projects/orbital.html"), /data-lab="fixture-lab".*<strong>Fixture lab<\/strong>/s);
    console.log("Lab type and target changed on two lines; the date stayed in Keystatic's unquoted form.");

    await textbox(page, "Date").fill("2026-12-09");
    await save(page);
    assert.equal(await readFile(join(content, labFile), "utf8"), changed.replace("date: 2026-12-08", "date: 2026-12-09"));
    await build();
    console.log("The date field wrote an unquoted ISO date. Astro normalised it for Zod.");

    await selectOption(page, "island Type", "iframe");
    await save(page);
    await build({ fails: /An iframe or URL target needs an HTTPS address/ });
    console.log("An iframe with a component-name target fails the build.");
  });
}

async function sideProjectChecks(page) {
  const file = "side-projects.json";
  const stealth = "stealth-projects.json";
  const url = "singleton/sideProjects";
  const stealthUrl = "singleton/stealthProjects";

  await restoreAfter([file], async () => {
    await open(page, url);
    await rowAdd(page, { ID: "roundtrip-side", Name: "Fixture side project", "One-liner": "Fixture summary.", Order: "3" });
    await save(page);
    await build();
    assert.match(await built("index.html"), /Fixture side project/);
    const dialog = await rowEdit(page, "Fixture side project");
    await textbox(dialog, "One-liner").fill("Edited fixture summary.");
    await button(dialog, "Done").click();
    await save(page);
    await build();
    assert.match(await built("index.html"), /Edited fixture summary\./);
    await rowMove(page, "Fixture side project", "Spectral");
    await save(page);
    await build();
    const publicRows = await items(file);
    assert.deepEqual(publicRows.map(({ id }) => id), ["roundtrip-side", "spectral"]);
    assert.deepEqual(Object.keys(publicRows[0]), ["id", "name", "status", "oneLiner", "order"]);
    const html = await built("index.html");
    assert.ok(html.indexOf("Spectral") < html.indexOf("████") && html.indexOf("████") < html.indexOf("Fixture side project"));
    console.log("Public side projects saved as plain rows. The site sorts both files by order.");
  });

  await restoreAfter([stealth, file], async () => {
    await open(page, stealthUrl);
    const dialog = await rowEdit(page, "Fixture stealth");
    assert.equal(await dialog.getByRole("textbox").count(), 4);
    assert.equal(await textbox(dialog, "Mask").inputValue(), "████");
    assert.equal(await textbox(dialog, "Order").inputValue(), "2");
    await button(dialog, "Done").click();
    const [mask] = await items(stealth);
    await writeFile(join(content, stealth), JSON.stringify({ items: [{ ...mask, oneLiner: "Synthetic rejected field" }] }));
    await build({ fails: /Unrecognized key.*oneLiner/i });
    await writeFile(join(content, stealth), JSON.stringify({ items: [mask] }));

    const [publicRow] = await items(file);
    await writeFile(join(content, file), JSON.stringify({ items: [{ ...publicRow, id: mask.id }] }));
    await build({ fails: /Duplicate side project ID "fixture-stealth"/ });
    await writeFile(join(content, file), JSON.stringify({ items: [{ ...publicRow, order: mask.order }] }));
    await build({ fails: /Duplicate side project order 2/ });
    console.log("Stealth UI has only ID, Name, Mask and Order inputs. A one-liner, shared IDs and shared orders fail the build.");
  });
}

const playgroundFile = "playground.json";
const playgroundUrl = "singleton/playground";
const playgroundStill = (id) => `playground/items/${id}/media/src.png`;

async function playgroundChecks(page) {
  const still = playgroundStill("fixture-image");
  const route = join(site, "src/pages/roundtrip-playground.astro");
  const routeName = "roundtrip-playground.html";
  await writeFile(route, `---
import { Image } from "astro:assets";
import { getCollection } from "astro:content";
const items = await getCollection("playground");
---
{items.map(({ id, data }) => <div data-item={id}><Image src={data.media.src} alt={data.alt} width={320} format="webp" /></div>)}
`, { flag: "wx" });

  try {
    await restoreAfter([playgroundFile, still], async () => {
      const before = await readFile(join(content, playgroundFile));
      await build();
      const imageFrom = (html) => html.match(/data-item="fixture-image"[^>]*>\s*<img[^>]*src="([^"]+)"/)?.[1];
      const firstImage = imageFrom(await built(routeName));
      assert.match(firstImage, /^\/_astro\/.*\.webp$/);
      await open(page, playgroundUrl);
      const dialog = await rowEdit(page, "Fixture image");
      const media = dialog.getByRole("group", { name: "Media" });
      await upload(page, media, join(content, editorImage));
      await button(dialog, "Done").click();
      await save(page);
      assert.deepEqual(await readFile(join(content, playgroundFile)), before);
      assert.deepEqual(await readFile(join(content, still)), await readFile(join(content, editorImage)));
      await build();
      const image = imageFrom(await built(routeName));
      assert.match(image, /^\/_astro\/.*\.webp$/);
      assert.notEqual(image, firstImage);
      assert.ok((await readFile(join(site, "dist", image))).length > 0);
      console.log(`Playground replacement kept /${contentGitPath(still)} and emitted a new optimised WebP.`);
    });
  } finally {
    await rm(route);
  }
}

async function playgroundScale(page) {
  const rows = Array.from({ length: 171 }, (_, i) => {
    const number = String(i + 1).padStart(3, "0");
    const id = `scale-${number}`;
    return {
      id,
      title: `Synthetic fixture ${number}`,
      alt: "",
      media: { src: `/${contentGitPath(playgroundStill(id))}` },
      featured: false,
      visibility: "public",
      order: i + 1,
      keep: true,
    };
  });
  const imagePaths = rows.map(({ id }) => playgroundStill(id));
  try {
    await restoreAfter([playgroundFile, ...imagePaths], async () => {
      const fixture = await readFile(fixtureCard);
      await Promise.all(imagePaths.map(async (relativePath) => {
        const path = join(content, relativePath);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, fixture);
      }));
      await writeFile(join(content, playgroundFile), JSON.stringify({ items: rows }, null, 2) + "\n");
      const loadStarted = performance.now();
      await open(page, playgroundUrl);
      await button(page, "Drag Synthetic fixture 001").waitFor();
      const loadMs = performance.now() - loadStarted;

      const reorderStarted = performance.now();
      await rowMove(page, "Synthetic fixture 002", "Synthetic fixture 001");
      const reorderMs = performance.now() - reorderStarted;
      const reorderSaveStarted = performance.now();
      await save(page);
      const reorderSaveMs = performance.now() - reorderSaveStarted;
      assert.deepEqual(await items(playgroundFile), [rows[1], rows[0], ...rows.slice(2)]);
      const before = await readFile(join(content, playgroundFile), "utf8");

      const dialog = await rowEdit(page, "Synthetic fixture 002");
      await textbox(dialog, "Title").fill("Synthetic fixture 002 edited");
      await button(dialog, "Done").click();
      const saveStarted = performance.now();
      await save(page);
      const editSaveMs = performance.now() - saveStarted;
      const after = await readFile(join(content, playgroundFile), "utf8");
      const oldLine = '      "title": "Synthetic fixture 002",';
      const newLine = '      "title": "Synthetic fixture 002 edited",';
      assert.equal(after, before.replace(oldLine, newLine));
      const diffBytes = Buffer.byteLength(`-${oldLine}\n+${newLine}\n`);
      console.log(`171 playground rows: load ${Math.round(loadMs)} ms, reorder ${Math.round(reorderMs)} ms, reorder save ${Math.round(reorderSaveMs)} ms, one-row save ${Math.round(editSaveMs)} ms, diff ${diffBytes} bytes (+1/-1 line), JSON ${Buffer.byteLength(before)} bytes.`);
    });
  } finally {
    for (const relativePath of imagePaths) {
      const media = dirname(join(content, relativePath));
      for (const path of [media, dirname(media)]) await rmdir(path).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
  }
}

async function compareCheck(page) {
  await build();
  const doc = await built("projects/orbital.html");
  for (const width of [1280, 640, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.setContent(doc);
    const range = page.getByRole("slider", { name: "Reveal more of the second image" });
    const clip = page.locator(".comparison .after");
    await range.press("Home");
    const min = (await clip.boundingBox()).width;
    await range.press("End");
    const max = (await clip.boundingBox()).width;
    assert.ok(max > min + width / 2, `Native range at ${width}px revealed ${min}px to ${max}px`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
}

try {
  await start();
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 940 } });
  // Reload entries explicitly between cases so Vite cannot refresh the form during an edit.
  await page.routeWebSocket("**", () => {});
  await page.addInitScript(() => {
    // Capture Keystatic's serialized entry without changing the operating system clipboard.
    navigator.clipboard.write = async (items) => { window.roundtripClipboard = items; };
  });
  page.setDefaultTimeout(10000);
  await noOpChecks(page);
  await withFixtures(async () => {
    await playgroundScale(page);
    await labChecks(page);
    await sideProjectChecks(page);
    await playgroundChecks(page);
    await orbitalChecks(page);
    await stackChecks(page);
    await compareCheck(await browser.newPage());
  });
  await clean();
  console.log("Orbital round trip passed. Content tree is clean.");
} finally {
  await browser?.close();
  if (dev.exitCode === null && dev.signalCode === null) {
    const closed = once(dev, "exit");
    dev.kill();
    await closed;
  }
}
