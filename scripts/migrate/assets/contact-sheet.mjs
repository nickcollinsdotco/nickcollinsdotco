import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { blobPath, save, sheet } from "./common.mjs";
import { items } from "./inventory.mjs";

const escape = (value) =>
  String(value ?? "Unknown").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const cards = [];
for (const item of items) {
  const { image, video, type } = item;
  const media = type === "video" ? video : image;
  const thumb = image
    ? sharp(blobPath(image), { page: 0, pages: 1 })
        .rotate()
        .resize({ width: 320 })
    : sharp(
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#343738"/>' +
            (type === "video"
              ? '<path d="M151 83v34l27-17z" fill="#e1e2de"/>'
              : "") +
            "</svg>",
        ),
      );
  await save(
    join(sheet, item.thumb),
    await thumb.webp({ quality: 70 }).toBuffer(),
  );
  const flags = [
    type,
    item.featured && "Featured",
    item.hidden && "Hidden",
    item.draft && "Draft",
    item.duplicate && "Duplicate",
  ]
    .filter(Boolean)
    .map(escape)
    .join(" · ");
  const dims = media?.width
    ? media.width + " × " + media.height
    : "Dimensions unavailable";
  const size =
    media?.bytes == null
      ? "Size unknown"
      : media.bytes.toLocaleString("en-US") + " B";
  cards.push(`<article data-slug="${escape(item.slug)}" data-type="${type}" data-featured="${item.featured}" data-hidden="${item.hidden}">
    <img width="320" height="200" loading="lazy" src="${item.thumb}" alt="">
    <div class="body"><small>${flags}</small><h2>${escape(item.title)}</h2>
    <p class="slug">${escape(item.slug)}</p><p>Order ${escape(item.order)} · ${dims} · ${size}</p>
    ${item.projects.length ? "<p>Project · " + item.projects.map(escape).join(", ") + "</p>" : ""}
    <label class="keep"><input type="checkbox" checked> Keep</label>
    <label>Note<textarea rows="2"></textarea></label></div></article>`);
}
const template = await readFile(
  new URL("./sheet.html", import.meta.url),
  "utf8",
);
await save(
  join(sheet, "index.html"),
  template.replace("<!-- entries -->", () => cards.join("\n")),
);
await save(
  join(sheet, "keep-list.template.json"),
  items.map(({ slug, title }) => ({ slug, title, keep: true, note: "" })),
);
