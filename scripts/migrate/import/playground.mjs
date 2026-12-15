import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { outputRoot } from "../export/common.mjs";

const site = fileURLToPath(new URL("../../../apps/site/", import.meta.url));
const sharp = createRequire(join(site, "package.json"))("sharp");
const json = async path => JSON.parse(await readFile(path, "utf8"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const videoHashes = {
  "nco-wireframe": "7d51efe0141bc8c5aa1fc813f6cc2f6ef96a6c4fd83da752b5a75282f526d11f",
  "deo-vr-worlds-video": "0f1eab8cdc42933c043ba614feee749cf0f0b392d213db9b1b54ccb4591490d3",
};

// The twelve omissions in MIGRATION_PROJECTS, including gallery positions (one-based).
function heldHashes(projects, assets) {
  const held = new Set();
  for (const [slug, fields] of Object.entries({
    orbital: ["0 Thumbnail", "Image 3", "Image 4", "Image 5"],
    "orbital-rule-engine": ["0 Thumbnail", 5, 6, 8, 9],
    "orbital-design-system": ["0 Thumbnail", "Image 3"],
    instaslots: ["0 Thumbnail"],
  })) {
    const row = projects.find(project => project.slug === slug).fields;
    for (const key of fields) {
      const image = typeof key === "string" ? row[key].value :
        Object.values(row["Gallery Featured"].value[key - 1].fieldData).find(field => field.type === "image").value;
      const hash = assets.get(image.url)?.sha256;
      if (!hash) throw Error("Missing held image for " + slug);
      held.add(hash);
    }
  }
  return held;
}

function projectFor(id) {
  for (const [prefix, project] of [
    ["rule-engine", "orbital-rule-engine"], ["ods", "orbital-design-system"],
    ["redmenta-audit", "redmenta-ux-audit"], ["armstrong", "armstrong-operations"],
    ["kew", "kew-labs"], ["hard-rock-casino", "hard-rock-bet"],
    ["skilling-design-system"], ["skilling-rebrand"], ["skilling"], ["orbital"],
    ["deo-vr"], ["the-entrepreneur"], ["pirateplay"], ["winny"], ["dreamz"],
  ]) {
    if (id === prefix || id.startsWith(prefix + "-")) return project ?? prefix;
  }
}

async function videoPoster(id, url, directory) {
  const file = join(directory, id + ".mp4");
  let bytes;
  try {
    bytes = await readFile(file);
  } catch (error) {
    if (error.code !== "ENOENT" || new URL(url).origin !== "https://framerusercontent.com") throw error;
    const response = await fetch(url);
    if (!response.ok) throw Error("Video download failed for " + id);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (digest(bytes) !== videoHashes[id]) throw Error("Video changed for " + id);
  await writeFile(file, bytes);
  return execFileSync("ffmpeg", ["-loglevel", "error", "-ss", "1", "-i", file, "-frames:v", "1",
    "-f", "image2pipe", "-vcodec", "png", "-"], { maxBuffer: 64 * 1024 ** 2 });
}

async function main() {
  const root = dirname(outputRoot());
  const collection = name => json(join(root, "export/collections", name + ".json"));
  const { items: rows } = await collection("playground");
  const eligible = rows.filter(row => row.draft === false && row.fields.Hidden.value === false);
  const review = join(root, "reviews");
  const holds = await json(join(review, "playground-holds.json"));
  const ids = new Set(eligible.map(row => row.slug));
  if (!Array.isArray(holds) || new Set(holds).size !== holds.length ||
      holds.some(id => !ids.has(id)) || ids.size !== eligible.length) {
    throw Error("Invalid Playground review list or duplicate export IDs");
  }
  const expected = eligible.length - holds.length;
  const approved = eligible.filter(row => !holds.includes(row.slug));
  // Previously withheld descriptions stay outside Git until their rows are cleared.
  const cleared = approved.some(row => !Object.hasOwn(descriptions, row.slug))
    ? await json(join(review, "playground-held-alt.json")) : {};
  const assets = new Map((await json(join(root, "assets/index.json"))).assets.map(asset => [asset.url, asset]));
  const held = heldHashes((await collection("projects")).items, assets);
  const projects = await readdir(join(site, "src/content/projects"));
  const directory = join(root, "playground-video");
  await mkdir(directory, { recursive: true });

  async function blob(url) {
    const asset = assets.get(url);
    const bytes = await readFile(join(root, "assets/blobs", asset.sha256 + "." + asset.format));
    if (digest(bytes) !== asset.sha256 || held.has(asset.sha256)) throw Error("Unapproved image");
    return bytes;
  }

  // The index counts the original and the 512 px preview separately.
  // Even hidden variants stay in the private directory only.
  for (const { slug, fields } of rows) {
    const image = fields.Image.value;
    if (!assets.get(image?.url)?.animated) continue;
    if (!/^[a-z0-9-]+$/.test(slug)) throw Error("Invalid GIF slug");
    for (const [url, suffix] of [[image.url, ""], [image.thumbnailUrl, "-512"]]) {
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", "pipe:0", "-an",
        "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        join(directory, slug + suffix + ".mp4")], { input: await blob(url) });
    }
  }

  const items = [];
  for (const { slug: id, fields } of approved) {
    if (!/^[a-z0-9-]+$/.test(id)) throw Error("Invalid slug");
    const image = fields.Image.value;
    const video = fields.Video.value?.url;
    if (image && held.has(assets.get(image.url).sha256)) continue;
    const source = image ? await blob(image.url) : await videoPoster(id, video, directory);
    const project = projectFor(id);
    if (project && !projects.includes(project)) throw Error("Missing project " + project);
    const src = "/src/content/playground/items/" + id + "/media/src.webp";
    const file = join(site, src);
    await mkdir(dirname(file), { recursive: true });
    const alt = descriptions[id] ?? cleared[id];
    if (typeof alt !== "string" || !alt.trim()) throw Error("Missing description for " + id);
    // The icon animation begins on an empty canvas.
    const page = id === "the-entrepreneur-icons" ? 205 : 0;
    await sharp(source, { page }).autoOrient().resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 92 }).toFile(file);
    items.push({ id, title: fields.Title.value.trim(), alt, project,
      media: { src, video }, featured: fields.Featured.value, visibility: "public", order: fields.Order.value, keep: true });
  }
  if (items.length !== expected) throw Error("Review exclusions before importing " + items.length + " rows");
  await writeFile(join(site, "src/content/playground.json"), JSON.stringify({ items }, null, 2) + "\n");
}

const descriptions = {
  "nco-wireframe": "A dark portfolio homepage shows a dotted wireframe beneath a yellow smiley.",
  "deo-vr-worlds-video": "A glacier fills the preview beside a virtual reality video description.",
  "deo-vr-worlds": "Circular destination previews sit above a row of trending videos.",
  "deo-vr": "Tilted video pages feature an aerial view of a glacier.",
  "rule-engine-node-loader": "A progress bar tracks node generation in a dark rule editor.",
  "modifica-brand": "A brand board pairs yellow and blue geometric graphics with type samples.",
  "spctrl-post-01": "Pale lettering sits over a chequered advert for automated agents.",
  "spctrl-poster-02": "Arrows connect the words design, create and automate on black.",
  "spctrl-banner": "A pixel pattern frames white lettering on a multicoloured banner.",
  "rule-engine-mess": "Dozens of rule editor screens spread across a design canvas.",
  "rule-engine-zone": "A dashed outline marks the contextual panel in a dark wireframe.",
  "spctrl-poster": "A triangle sits at the centre of a dark grid with star-shaped intersections.",
  "books-copy": "Blue and green blocks frame an automation poster.",
  "rule-engine-01": "Six wireframes compare different arrangements of a rule editor.",
  "jabberwocky": "A collage shows variations of a striped black logo.",
  "books": "A book with a sunset gradient cover stands on two other books.",
  "skilling-wizard-concept": "A screen shows a drawn figure connecting several interface panels.",
  "nbc-landing-page-exploration": "A notebook contains columns of hand-drawn page layouts.",
  "armstrong-design-system-cover": "A shield emblem sits beside a stacked white wordmark.",
  "orbital-cms-concept": "A country table appears beside an Austrian revenue summary.",
  "orbital-mobile": "A mobile navigation drawer sits beside a country dashboard.",
  "instaslots-banner-concept": "Wide and narrow casino banners pair illustrations with red buttons.",
  "instaslots-emoji-concept": "Eight colourful tiles feature symbols including cherries and playing cards.",
  "instaslots-brand-concept-02": "A casino homepage sits beside a cherry icon on a neon street.",
  "orbital-concept-04": "A phone displays a country list beside an orbital logo.",
  "klonk-wireframes-01": "A gaming wireframe shows groups, live games and a chat panel.",
  "orbital-wireframe-table": "A floating action bar overlays selected rows in a country table.",
  "orbital-wireframe-games": "A dark configuration screen groups coloured tags into rows.",
  "skilling-design-system-styleguide": "Style guide panels show type samples, colour scales and gradients.",
  "redmenta-audit-navigation": "Numbered notes highlight navigation and contrast issues in a design audit.",
  "redmenta-audit-usability": "Five illustrations introduce usability principles on a white slide.",
  "redmenta-audit-01": "A blue presentation slide pairs an education platform description with a laptop.",
  "redmenta-audit-homepage": "An annotated homepage sits beside a list of audit findings.",
  "pirateplay-deposit-bar": "A design sheet compares deposit buttons and wallet balances.",
  "orbital-action-bar-exploration": "A country selector opens above a floating action bar.",
  "orbital-badges": "Three hexagonal space badges feature different letterforms.",
  "orbital-logo-concept-03": "Four app icons show the same orbital mark on different backgrounds.",
  "orbital-logo-concept-02": "A white orbital symbol overlays rocky terrain beside two green logo variants.",
  "orbital-concept-03": "A compact navigation bar sits above a casino promotion.",
  "orbital-sidemenu": "Two side menus compare compact icons with expanded labels.",
  "orbital-core-view-01": "A breadcrumb menu opens above a dark three-panel wireframe.",
  "orbital-core-view-09": "A highlighted list row corresponds to a contextual panel on the right.",
  "ods-breadcrumb-nav": "A design canvas shows breadcrumb variants with explanatory notes.",
  "ods-elevations": "Nested dark rectangles demonstrate changes in surface elevation.",
  "ods-input-text-area": "A grid compares text areas with hints, validation and formatting controls.",
  "ods-input-field-select": "Select fields appear in open, closed and validation states.",
  "ods-table-dropdown-02": "A column menu opens over a table beside a separate menu example.",
  "ods-table-dropdown": "Table settings show sorting, views and column switches.",
  "ods-toggle-examples": "A blue canvas displays table settings and labelled switches.",
  "orbital-login": "A login form sits beside an astronaut facing a glowing ring.",
  "ods-tokens": "A colour palette opens beside examples of backdrop blur.",
  "winny-search": "Search suggestions appear over rows of casino games.",
  "winny-bonus": "A deposit dialogue offers a first deposit bonus.",
  "pirateplay-wallet": "Desktop and mobile headers show a yellow wallet control.",
  "pirateplay-design-system": "A design canvas compares deposit and balance controls across three boards.",
  "dreamz-history": "Three mobile screens show account and game history.",
  "dreamz-brand": "A white wordmark floats over a pastel gradient.",
  "jurianni-watches-brand": "A watch brand board combines monograms, symbols and packaging motifs.",
  "skilling-crypto-wallet": "Angled wallet screens appear alongside colourful hand-drawn notes.",
  "skilling-multi-account-signup": "Identity checks and document uploads appear over a blue onboarding flow.",
  "skilling-appstore-image-generator": "A presentation shows templates for generating app store screenshots.",
  "skilling-rebrand-02": "A trading platform rebrand pairs a dark login screen with a light landing page.",
  "skilling-03": "Trading app mock-ups surround a dropdown component guide.",
  "nbc-doodle-04": "A black ink drawing shows dark eyes, long lashes and a looping nose.",
  "nbc-doodle-03": "Three versions of a line drawing show progressively darker facial features.",
  "nbc-doodle-02": "Small abstract drawings fill a face-shaped outline.",
  "nbc-doodle-01": "Black steps overlap a red circle.",
  "mbc-logo-animation": "Four translucent grey circles overlap in a horizontal row.",
  "kew-k1-web-specs-02": "A speaker product page features a swimmer against dark blue water.",
  "kew-k1-web-specs": "Line drawings and specifications describe a portable speaker.",
  "kew-k1-specs-03": "Dimensioned drawings position a geometric logo on a speaker grille.",
  "kew-k1-specs-02": "Technical drawings show wordmark spacing on the side of a speaker.",
  "kew-k1-specs-01": "A diagram measures the spacing of speaker controls.",
  "kew-k1-colour-copper": "A black portable speaker has a copper grille and matching controls.",
  "kew-k1-colour-orange": "An orange speaker grille sits over radiating flower petals.",
  "kew-k1-grills": "Several red and black speaker grille samples lie on a sheet.",
  "kew-labs-logomark": "A thin white geometric mark overlays coloured light trails.",
  "kew-k1-splash": "A rounded white outline frames a speaker title on a dark textured background.",
  "kew-k1-concept": "A copper speaker rests on a reflective surface.",
  "kew-web-concept": "A product page combines a speaker close-up, feature list and lifestyle photographs.",
  "kew-k1-exploded": "An exploded view separates a speaker casing, drivers and grilles.",
  "kew-labs-gif": "A white square logo overlays flowing green, pink and purple lines.",
  "skilling-dashboard-01": "A laptop shows a trading dashboard with purple and red charts.",
  "skilling-component-dropdown-03": "Dropdown templates demonstrate icons, avatars and secondary labels.",
  "skilling-component-dropdown-02": "Two design boards compare menu elements and assembled dropdowns.",
  "skilling-component-dropdown-01": "A component sheet groups menu rows into atoms and molecules.",
  "done-branding": "Gold lettering sits below a black and gold marbled pattern.",
  "lab-01": "Blue and white geometric shapes cross a pink cellular texture.",
  "skilling-rebrand-concept-06": "A white trading wordmark overlays folds of blue fabric.",
  "skilling-rebrand-concept-05": "Four brand layouts combine coloured circles, type samples and trading screens.",
  "skilling-rebrand-concept-04": "A white trading layout mixes balance cards, charts and coloured circles.",
  "skilling-rebrand-concept-03": "A phone displaying a trading chart floats between three-dimensional shapes.",
  "skilling-rebrand-concept-01": "A dark trading landing page includes charts and angled phone mock-ups.",
  "skilling-rebrand-concept-02": "A long light landing page combines colourful shapes and trading app previews.",
  "skilling-open-magnus": "A chess player sits behind a board alongside campaign graphics.",
  "skilling-banner-01": "A trading banner pairs a phone with a blue call to action.",
  "skilling-02": "A laptop and handheld phone display trading prices and charts.",
  "skilling-01": "Red and green candlesticks rise from a phone surrounded by company logos.",
  "scoopbroker-web-landing": "A long black and red landing page promotes buying and selling footage.",
  "scoopbroker-feature-05": "A dark map shows locations and a circular search area.",
  "scoopbroker-feature-03": "A map below a video preview asks for the filming location.",
  "scoopbroker-features": "Mobile wireframes show a shopping basket and purchase flow.",
  "scoopbroker-feature-01": "A mobile album view shows image prices and an offer button.",
  "scoopbroker-feature-02": "Two phone mock-ups illustrate how to make a counteroffer.",
  "perfecto-digital-lockup": "A white digital agency wordmark overlays a blue photograph.",
  "perfecto-digital-brand": "Two hands reach towards a black and white corner logo.",
  "palmeras-property": "A property development wordmark sits over green palm leaves.",
  "hard-rock-casino-login-concept": "A login form sits beside a running American football player.",
  "haus-of-lenny-notebook": "A black spiral notebook carries a gold title.",
  "haus-of-lenny-soap": "A dark rectangular soap bar has an embossed wordmark.",
  "haus-of-lenny-calendar": "A black calendar uses oversized gold lettering above an October grid.",
  "haus-of-lenny-label": "A woven label with gold lettering is sewn onto black fabric.",
  "guts-promo-ad": "A red sports advert frames a footballer inside a circular graphic.",
  "guts-casino-landing": "A casino homepage pairs an illustrated character with game promotions.",
  "gig-affiliates-brands": "A vertical series of colourful panels presents several gaming brands.",
  "gig-superlenny-banner": "A black leather banner carries a gold slogan and wordmark.",
  "gig-high-roller-casino-presentation-01": "A slide shows a casino running on a desktop, phone and tablet.",
  "gig-high-roller-casino-splash": "Three cartoon characters stand beneath a yellow casino logo.",
  "gig-high-roller-casino": "A crowd of illustrated characters surrounds a yellow wordmark.",
  "gig-superlenny-hef-banner": "A narrow red tribute banner carries handwritten yellow lettering.",
  "ftcs-web-02": "A square lettermark sits over a blue forest photograph.",
  "ftcs-web-01": "A technology page pairs a drone photograph with a translucent red rectangle.",
  "intergiro-branding": "Two angled phones sit between black and blue payment cards.",
  "armstrong-brand-concept-02": "A seated figure in a spacesuit separates text from a large stacked heading.",
  "armstrong-brand-concept-01": "A space-themed website combines lunar phases, an astronaut and oversized lettering.",
  "the-entrepreneur-03": "Business education posters line an underground railway platform.",
  "the-entrepreneur-icons": "A white angular arrow surrounds a purple dot on a dark background.",
  "the-entrepreneur-01": "A collage of business education pages shows video interviews and articles.",
  "calculator-01": "A dark calculator keypad has a stepped white outline.",
  "orbital-concept-01": "A dark casino dashboard shows a promotional carousel and game tiles.",
  "wader-ps": "An image editor shows a green robotic portrait and its layer stack.",
  "armstrong-deposit-bars": "Three panels compare deposit controls across different casino brands.",
  "cc0-chains": "Desktop and mobile layouts present blockchain options surrounded by floating logos.",
  "featured-icons": "Glowing badge icons appear beside two achievement notifications.",
  "doodle-01": "A cream illustration packs small line drawings inside a rounded face.",
  "presentation": "A design canvas contains rows of monochrome presentation templates.",
  "kew-labs-wallpaper": "A white angular logo sits over pink and green light trails.",
  "skilling-screener": "A stock screener shows a watchlist, market filters and miniature charts."
};
await main();
