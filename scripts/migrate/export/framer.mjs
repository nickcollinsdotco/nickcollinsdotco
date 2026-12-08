// This function runs inside the Framer CLI VM. All Framer calls are reads.
export async function collect() {
  const fs = require("fs");
  const collections = {};
  const leftovers = [];
  for (const c of await framer.getCollections()) {
    const fields = await c.getFields();
    const rows = await c.getItems();
    if (!["Projects", "Playground"].includes(c.name)) {
      leftovers.push({
        id: c.id,
        name: c.name,
        fieldCount: fields.length,
        itemCount: rows.length,
      });
      continue;
    }
    const names = new Map(fields.map((f) => [f.id, f.name]));
    if (new Set(names.values()).size !== fields.length)
      throw Error("Duplicate field names in " + c.name);
    const items = rows.map(({ id, slug, draft, fieldData }) => ({
      id,
      slug,
      draft,
      fields: Object.fromEntries(
        Object.entries(fieldData).map(([key, v]) => [names.get(key) ?? key, v]),
      ),
    }));
    collections[c.name.toLowerCase()] = {
      collection: { id: c.id, name: c.name },
      fields,
      items,
    };
  }
  const catalog = await framer.getFonts();
  const bySelector = new Map(catalog.map((font) => [font.selector, font]));
  const usedFonts = new Map();
  function findFonts(value) {
    if (typeof value === "string") {
      const match = bySelector.get(value);
      if (match) usedFonts.set(match.selector, match);
    } else if (value && typeof value === "object") {
      if (value.selector && value.family) usedFonts.set(value.selector, value);
      for (const child of Object.values(value)) findFonts(child);
    }
  }
  const pages = [],
    unresolved = [];
  for (const page of await framer.getNodesWithType("WebPageNode")) {
    const texts = [],
      media = new Map();
    const nodes = await page.getNodesWithType("TextNode");
    findFonts(nodes);
    mediaLinks(nodes, "", media);
    const pending = new Map(nodes.map((node) => [node.id, node]));
    const detail = Object.values(collections).find(
      (c) => c.collection.id === page.collectionId,
    );
    const pagePath = detail
      ? page.path.replace(/:[^/]+$/, ":" + detail.collection.name)
      : page.path;
    const tree = await framer.agent.getNode({ id: page.id }, { pagePath });
    function visit(node) {
      if (!node || typeof node !== "object") return;
      findFonts(node.attributes);
      mediaLinks(node.attributes, "", media);
      if (pending.has(node.id)) {
        const { id, name } = pending.get(node.id);
        texts.push({ id, name: name ?? null, text: getInnerText(node) });
        pending.delete(id);
      }
      for (const child of node.children ?? []) visit(child);
    }
    visit(tree);
    if (page.path === "/") {
      const byId = new Map(nodes.map((node) => [node.id, node]));
      const plain = await Promise.all(
        texts.map(({ id }) => byId.get(id).getText()),
      );
      texts.forEach((row, index) => {
        row.text = plain[index];
      });
    }
    for (const { id, name } of pending.values()) {
      texts.push({ id, name: name ?? null, text: null });
      unresolved.push({
        page: pagePath,
        id,
        issue: "Missing from page-scoped text tree",
      });
    }
    const instances = (
      await page.getNodesWithType("ComponentInstanceNode")
    ).map(({ id, name, componentName, controls }) => ({
      id,
      name,
      componentName,
      controls,
    }));
    findFonts(instances);
    mediaLinks(instances, "", media);
    mediaLinks(await page.getNodesWithType("FrameNode"), "", media);
    pages.push({
      path: pagePath,
      framerPath: page.path,
      nodeId: page.id,
      draft: page.draft,
      texts,
      instances,
      media: [...media.keys()].sort(),
    });
  }
  const redirects = (await framer.getRedirects()).map(
    ({ id, from, to, expandToAllLocales }) => ({
      id,
      from,
      to,
      expandToAllLocales,
    }),
  );
  const textStyles = await framer.getTextStyles();
  findFonts(textStyles);
  const styles = {
    colors: await framer.getColorStyles(),
    text: textStyles,
    fonts: [...usedFonts.values()].sort((a, b) =>
      a.selector < b.selector ? -1 : a.selector > b.selector ? 1 : 0,
    ),
  };
  const site = {
    project: await framer.getProjectInfo(),
    publish: await framer.getPublishInfo(),
    customCode: await framer.getCustomCode(),
  };
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify({
      collections,
      leftovers,
      pages,
      redirects,
      styles,
      site,
      unresolved,
    }),
  );
}
