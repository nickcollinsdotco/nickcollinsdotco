import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { outputRoot } from "../export/common.mjs";

const site = new URL("../../../apps/site/", import.meta.url);
const { dump } = createRequire(new URL("package.json", site))("js-yaml");
const defaultContent = fileURLToPath(new URL("src/content/", site));

// These nodes match the visible accordions and grid across all three captures.
// Other variants include hidden tools, schools and placeholder work histories.
export const workIds = ["bdHuzfO3o", "MAgmKRIZX", "QBaNG2W1v", "Eyrz1KPeB", "Hiqf7A60c"];
export const educationIds = ["iRCxq3qY6", "s8S_4FU6m"];
export const toolIds = [
  "SxKsdILgv", "qgwoMlO4p", "j43C0nOxK", "Xml9nIXs4", "Y2AZnbsMX", "JmEFpNcc_",
  "BE73oBbX9", "p5bTxRklY", "aXq7JvGj8", "uhVCbtxCf", "CHS51jJ6o", "Qkac5Md2J",
  "OiPEzzFuX", "Nf979Plm2", "CdGuwbKtT", "XD1FYySxV", "xiT94ANgN", "YVMzXpRAQ",
  "nDBpxpq6j", "Jva4m8tRb", "wuSMabUDs", "rE9cOYpy9", "eIDqbDx8_", "GEnW8RjoC",
  "HPLfvaLmQ", "qWiaqRKLm", "qz8Q5Suuq", "wH4Cg8GlM", "kX0EJmE3v", "Vi9FMY70Q",
  "XbrQpnzPd", "Vv8DqnAZD", "JOioeKJXu", "oj4hgOpT7", "JOCZnJTQj", "f9Sm_sbw0",
  "NWB2OPsTL", "OPYPYdgol", "y4gxJQH4l", "VmK25t_kO", "WPlf30t6z", "fq3LaYOxK",
];

function node(rows, id) {
  const match = rows.find(row => row.id === id);
  if (!match) throw Error(`Missing reviewed Framer node ${id}`);
  return match;
}

const slug = text => text.toLowerCase().replaceAll("'", "").replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
const json = value => JSON.stringify(value, null, 2) + "\n";

function history(page) {
  return [...workIds, ...educationIds].map((id, index) => {
    const { sxQGxJBfI: organisation, WvSCM3kyi: title, RjXqHRVUg: dates, GQKbQKTu1: html } = node(page.instances, id).controls;
    const match = /^(\d{4})(?:\s*-\s*(\d{4}|Today))?$/.exec(dates);
    if (!match) throw Error(`${organisation}: unsupported dates ${dates}`);
    const summary = html?.replaceAll('<p><br class="trailing-break"></p>', "")
      .replaceAll("</p><p>", "\n\n").replace(/^<p>|<\/p>$/g, "").replaceAll("&amp;", "&");
    if (summary && /[<>]/.test(summary)) throw Error(`Unrecognised markup in ${organisation}`);
    return {
      id: slug(organisation), kind: workIds.includes(id) ? "work" : "education",
      organisation, title, start: match[1], end: match[2] === "Today" ? "present" : match[2],
      summary: summary || undefined, order: index + 1,
    };
  });
}

function mdx(title, summary, ...blocks) {
  return "---\n" + dump({ title, summary, seo: {} }) + "---\n" + blocks.join("\n\n") + "\n";
}

export async function importPages(exportDir = outputRoot(), contentDir = defaultContent) {
  const read = async file => JSON.parse(await readFile(join(exportDir, file + ".json"), "utf8"));
  const [about, contact, stack, meta] = await Promise.all(["pages/about", "pages/contact", "pages/stack", "live/meta"].map(read));
  const aboutText = id => node(about.texts, id).text;
  const intro = aboutText("safr4DZBV");
  const paragraphs = aboutText("g_qCasG19").split(/\n{2,}/);
  const focus = paragraphs.pop();
  const contactHeading = node(contact.texts, "CyUytV5Ju").text;
  const stackHeading = node(stack.texts, "ZoRfeLAqv").text;
  const email = node(contact.instances, "rLFGfisGO").controls.gnxB9JgXH;
  if (email !== "hi@nickcollins.co") throw Error("Public contact address changed");
  const homeMeta = meta.find(entry => entry.url === "https://www.nickcollins.co/");
  const tools = toolIds.map((id, index) => {
    const { FLYjCt1Tj: name, hc5MivspW: note } = node(stack.instances, id).controls;
    return { id: slug(name), name, note: note || undefined, order: index + 1 };
  });
  const settings = {
    name: homeMeta.title.split(" | ")[0],
    headline: "Design engineer",
    subline: "Design systems and rule-driven product UX",
    availability: "Senior Design Engineer @ Tradeify · Open to conversations",
    email,
    // The export omits the shared footer. These are its published anchors, in display order.
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/nfbcollins/" },
      { label: "GitHub", href: "https://github.com/nickcollinsdotco" },
      { label: "X", href: "https://x.com/nickcollins___" },
      { label: "Figma", href: "https://www.figma.com/@nickcollins" },
    ],
    description: homeMeta.description,
  };
  if (settings.description.length > 170) throw Error("Review the sentence boundary for the live description");
  const files = {
    "pages/about/index.mdx": mdx("About", intro, "# " + intro, ...paragraphs, "**" + focus + "**",
      aboutText("jsRU3XAqj"), `[${aboutText("cg18EJj__").replaceAll("[", "\\[").replaceAll("]", "\\]")}](mailto:${email})`,
      "## " + aboutText("aRTg6RvMr"), "## " + aboutText("yGkYlcDWJ")),
    "pages/contact/index.mdx": mdx("Contact", contactHeading, "# " + contactHeading, `[${email}](mailto:${email})`),
    "pages/stack/index.mdx": mdx("Stack", stackHeading, "# " + stackHeading),
    "experience.json": json({ items: history(about) }),
    "stack.json": json({ items: tools }),
    "site.json": json(settings),
  };
  for (const [file, contents] of Object.entries(files)) {
    const destination = join(contentDir, file);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, contents);
  }
}

if (import.meta.main) await importPages();
