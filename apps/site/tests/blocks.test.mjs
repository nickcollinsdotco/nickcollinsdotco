import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "parse5";
import { astro, run, site } from "./support.mjs";

function descendants(node) {
  return (node.childNodes ?? []).flatMap(child => [child, ...descendants(child)]);
}
const attr = (node, name) => node.attrs?.find(attribute => attribute.name === name)?.value;
const tag = (nodes, name) => nodes.filter(node => node.tagName === name);

test("case-study pages and the editor fixture render accessible static blocks", async () => {
  const workspace = await mkdtemp(join(tmpdir(), "study-blocks-"));
  const root = join(workspace, "apps/site");
  try {
    await mkdir(root, { recursive: true });
    await symlink(join(site, "node_modules"), join(root, "node_modules"), "junction");
    for (const file of ["src", "public", "astro.config.mjs", "tsconfig.json", "package.json", "budgets.json"]) {
      await cp(join(site, file), join(root, file), { recursive: true });
    }
    await mkdir(join(root, "scripts"));
    await cp(join(site, "scripts/budgets.mjs"), join(root, "scripts/budgets.mjs"));
    await mkdir(join(workspace, "docs/rebuild"), { recursive: true });
    await cp(join(site, "../../docs/rebuild/redirect-map.json"), join(workspace, "docs/rebuild/redirect-map.json"));
    await mkdir(join(workspace, "scripts/migrate/import"), { recursive: true });
    await mkdir(join(workspace, "scripts/migrate/export"), { recursive: true });
    for (const file of ["import/projects.mjs", "import/reviewed.json", "import/reviewed-copy.json", "export/common.mjs"]) {
      await cp(join(site, "../../scripts/migrate", file), join(workspace, "scripts/migrate", file));
    }
    const projects = join(root, "src/content/projects");
    const fixture = join(site, "tests/fixtures/projects/orbital");
    await mkdir(join(projects, "blocks-fixture"));
    await cp(join(fixture, "index.mdx"), join(projects, "blocks-fixture/index.mdx"));
    for (const file of ["thumbnail/src.png", "entry-list.png", "field-editor.png"]) {
      await cp(join(fixture, file), join(projects, "orbital", file));
    }
    await run(process.execPath, [astro, "build"], { cwd: root, maxBuffer: 8 * 1024 * 1024 });
    for (const slug of ["orbital", "orbital-design-system", "orbital-rule-engine", "skilling", "skiller-whale", "blocks-fixture"]) {
      const page = descendants(parse(await readFile(join(root, "dist/projects", slug + ".html"), "utf8")));
      const nodes = descendants(tag(page, "article")[0]);
      const headings = page.filter(node => /^h[1-6]$/.test(node.tagName));
      assert.equal(tag(page, "h1").length, 1, slug);
      let level = 0;
      for (const heading of headings) {
        const rank = Number(heading.tagName.slice(1));
        assert.ok(rank <= level + 1, slug + " " + heading.tagName);
        level = rank;
      }
      const images = tag(nodes, "img");
      assert.ok(images.length > 0);
      for (const [index, image] of images.entries()) {
        for (const dimension of ["width", "height"]) assert.ok(Number(attr(image, dimension)) > 0);
        for (const name of ["alt", "srcset", "sizes"]) assert.notEqual(attr(image, name), undefined);
        assert.equal(attr(image, "loading"), index ? "lazy" : "eager");
        if (!index) assert.equal(attr(image, "fetchpriority"), "high");
      }
      assert.equal(tag(nodes, "script").length, 0);
      const links = tag(nodes, "a").map(link => attr(link, "href"));
      if (slug === "orbital") {
        for (const dive of ["orbital-rule-engine", "orbital-design-system"]) assert.ok(links.includes("/projects/" + dive));
      } else if (slug.startsWith("orbital-")) assert.ok(links.includes("/projects/orbital"));
      if (slug !== "blocks-fixture") continue;
      const group = name => nodes.find(node => attr(node, "class") === name);
      assert.ok(tag(descendants(tag(nodes, "aside")[0]), "dt").length);
      assert.equal(tag(descendants(group("decision")), "h2").length, 1);
      assert.equal(tag(descendants(group("decision")), "h3").length, 3);
      for (const detail of tag(nodes, "details")) assert.equal(detail.childNodes.find(node => node.tagName).tagName, "summary");
      assert.equal(tag(nodes, "details").length, 2);
      const figures = tag(descendants(group("gallery")), "figure");
      assert.equal(figures.length, 3);
      for (const figure of figures) assert.equal(tag(descendants(figure), "figcaption").length, 1);
      assert.ok(tag(descendants(group("token-strip")), "code").length);
      const compare = descendants(group("comparison"));
      assert.equal(tag(compare, "img").length, 2);
      assert.equal(attr(tag(compare, "input")[0], "type"), "range");
      const video = tag(nodes, "video")[0];
      assert.ok(attr(video, "poster"));
      assert.equal(attr(video, "preload"), "none");
      assert.equal(attr(video, "controls"), "");
      assert.equal(attr(video, "autoplay"), undefined);
      const lab = nodes.find(node => attr(node, "data-lab"));
      const link = tag(descendants(lab), "a")[0];
      assert.ok(attr(link, "href"));
      assert.equal(tag(descendants(link), "img").length, 1);
      assert.equal(tag(nodes, "iframe").length, 0);
    }
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});
