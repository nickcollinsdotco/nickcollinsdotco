/**
 * Content contract for nickcollins.co. LOCKED: field names, enums and shapes change only
 * through docs/rebuild/DECISIONS.md, and anything here is a "stop and ask" for Nick.
 *
 * Terms follow /CONTEXT.md. Everything validated here is PUBLIC content: it lives in a
 * public repo. Private and shared content never passes through this file.
 *
 * Wiring (src/content.config.ts) passes Astro's `image` helper in. Written against
 * Astro 7 (Zod 4 via `astro/zod`).
 */
import { reference, type SchemaContext } from "astro:content";
import { z } from "astro/zod";

type Image = SchemaContext["image"];

// ---------------------------------------------------------------------------
// Shared vocabulary
// ---------------------------------------------------------------------------

/** `delisted` is in the repo but never built. `unlisted` is built, noindex, off every list. */
export const visibility = z.enum(["public", "unlisted", "delisted"]);

/** Maps 1:1 from Framer's SHIPPED / WIP / CANCELLED / ON HOLD / INFO. */
export const projectStatus = z.enum(["shipped", "wip", "cancelled", "on-hold", "info"]);

/** A year, or a year and quarter: "2024", "2023-Q4". Sorts correctly as a string. */
export const period = z.string().regex(/^\d{4}(-Q[1-4])?$/, 'Use "2024" or "2023-Q4"');

const slug = z.string().regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/, "Lowercase letters, digits, dots and hyphens");

/** Internal path or absolute https URL. No protocol-relative or javascript: links. */
const href = z.union([z.string().regex(/^\/(?!\/)/, "Internal links start with a single /"), z.url({ protocol: /^https$/ }), z.string().regex(/^mailto:/)]);

const link = z.strictObject({ label: z.string().min(1), href });

const seo = z.strictObject({
  title: z.string().max(70).optional(),
  description: z.string().max(170).optional(),
});

function emptyObjectAsUndefined(value: unknown) {
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype
    && Object.keys(value).length === 0) return undefined;
  return value;
}

// ---------------------------------------------------------------------------
// Projects: one MDX file per slug in src/content/projects/. The file name is the slug.
// ---------------------------------------------------------------------------

export const projectSchema = (image: Image) =>
  z
    .strictObject({
      title: z.string().min(1),
      /** A case study has a page. A card has none: it appears in lists and its visuals live in the Playground. */
      kind: z.enum(["case-study", "card"]),
      /** Case studies only. A deep dive names its overview. */
      study: z.enum(["overview", "deep-dive", "standalone"]).optional(),
      overview: reference("projects").optional(),
      /** v0 = inferred from existing material, awaiting interview. Cards are always "final". */
      draft: z.enum(["v0", "final"]),
      status: projectStatus,
      featured: z.boolean().default(false),
      visibility,
      order: z.number().int().positive(),
      timeline: z.preprocess(
        emptyObjectAsUndefined,
        z.strictObject({ start: period, end: z.union([period, z.literal("present")]).optional() }).optional(),
      ),
      client: z.string().optional(),
      /** Nick's role on the project. */
      role: z.string().optional(),
      /** Roles and head counts only ("6 engineers, a PM and the CTO"). Never a person's name. */
      team: z.string().optional(),
      platform: z.string().optional(),
      /** The one label shown on the card. */
      category: z.string().optional(),
      tags: z.array(z.string().min(1)).default([]),
      /** What Nick did, as listed on the case study. Empty hides the list. */
      skills: z.array(z.string().min(1)).default([]),
      /** One or two sentences. Used on cards, in meta descriptions and in RSS. */
      summary: z.string().min(1).max(240),
      thumbnail: z.strictObject({
        src: image(),
        alt: z.string(),
        /** Public media URL. Never autoplays offscreen. */
        video: z.url({ protocol: /^https$/ }).optional(),
        poster: image().optional(),
      }),
      links: z.array(link).default([]),
      seo: seo.optional(),
    })
    .superRefine((project, ctx) => {
      const fail = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
      if (project.kind === "case-study" && !project.study) fail("study", "A case study needs a study type");
      if (project.kind === "card") {
        if (project.study) fail("study", "A card has no study type");
        if (project.overview) fail("overview", "A card has no overview");
        if (project.draft !== "final") fail("draft", 'A card has no draft state; use "final"');
      }
      if (project.study === "deep-dive" && !project.overview) fail("overview", "A deep dive names its overview");
      if (project.study !== "deep-dive" && project.overview) fail("overview", "Only a deep dive names an overview");
      if (project.thumbnail.video && !project.thumbnail.poster) fail("thumbnail", "A video thumbnail needs a poster");
      if (project.timeline?.end && project.timeline.end !== "present" && project.timeline.end < project.timeline.start) {
        fail("timeline", "The timeline ends before it starts");
      }
    });

/**
 * Frozen slugs. A case-study slug is a live URL; a card slug is the anchor that its old
 * URL redirects to (docs/rebuild/redirect-map.json). Renaming either breaks links.
 * The content tests fail if a project file exists that isn't listed here.
 */
export const CASE_STUDY_SLUGS = [
  "orbital",
  "orbital-rule-engine",
  "orbital-design-system",
  "skilling",
  "skiller-whale",
] as const;

export const CARD_SLUGS = [
  "alison-bethell-collins-design",
  "armstrong-operations",
  "deo-vr",
  "dreamz",
  "edv",
  "hard-rock-bet",
  "instaslots",
  "kew-labs",
  "new-century-education",
  "pirateplay",
  "redmenta",
  "redmenta-ux-audit",
  "revenuecat",
  "skilling-design-system",
  "skilling-rebrand",
  "steelhat-studio",
  "study-smarter",
  "szs",
  "the-entrepreneur",
  "vincent-demonchaux",
  "winny",
] as const;

// ---------------------------------------------------------------------------
// Playground: src/content/playground.json, { "items": [...] }. One owner per file.
// ---------------------------------------------------------------------------

const playgroundMedia = (image: Image) =>
  z.strictObject({
    /** A still image, or the poster when video is supplied. */
    src: image(),
    video: z.url({ protocol: /^https$/ }).optional(),
  });

export const playgroundItemSchema = (image: Image) =>
  z.strictObject({
    /** The slug. Astro's file loader requires the key to be called `id`. */
    id: slug,
    title: z.string().min(1),
    alt: z.string(),
    /** Every card's visuals carry their project here. */
    project: reference("projects").optional(),
    media: playgroundMedia(image),
    featured: z.boolean().default(false),
    /** No `unlisted`: a playground item has no URL of its own. */
    visibility: z.enum(["public", "delisted"]),
    order: z.number().int().nonnegative(),
    /** Nick's keep/archive mark from the contact sheet. Everything public is kept through Gate A. */
    keep: z.boolean().default(true),
  });

// ---------------------------------------------------------------------------
// Side projects: src/content/side-projects.json, { "items": [...] }.
// ---------------------------------------------------------------------------

const sideProjectStatus = z.enum(["live", "beta", "alpha", "wip"]);

export const sideProjectSchema = z.strictObject({
  id: slug,
  name: z.string().min(1),
  status: sideProjectStatus,
  url: z.url({ protocol: /^https$/ }).optional(),
  oneLiner: z.string().min(1).max(120),
  order: z.number().int().nonnegative(),
});

/**
 * A stealth row may carry its public name, never what the product is. The separate file and
 * strict keys enforce that: a description, one-liner or address fails the build.
 */
export const stealthProjectSchema = z.strictObject({
  id: slug,
  name: z.string().min(1),
  /** What the row shows instead of a one-liner. Must say nothing about the product. */
  mask: z.string().min(1).max(40),
  order: z.number().int().nonnegative(),
});

// ---------------------------------------------------------------------------
// Labs: one MDX file per slug in src/content/labs/. Curated showcase entries that
// link or embed lab.nickcollins.co. Used from the bake-off (fixtures) onward.
// ---------------------------------------------------------------------------

const labUrl = z.url({ protocol: /^https$/ });
const labEntry = z.strictObject({
  type: z.enum(["island", "iframe", "url"]),
  target: z.string().min(1),
}).refine(({ type, target }) => type === "island" || labUrl.safeParse(target).success, {
  path: ["target"],
  message: "An iframe or URL target needs an HTTPS address",
});

export const labSchema = (image: Image) =>
  z.strictObject({
    title: z.string().min(1),
    kind: z.enum(["experiment", "tool", "component", "external"]),
    visibility,
    /** The question the lab answers. Shown on the card. */
    question: z.string().min(1).max(160),
    presets: z.array(z.strictObject({ id: slug, label: z.string().min(1), query: z.string().optional() })).default([]),
    entry: labEntry,
    tags: z.array(z.string().min(1)).default([]),
    date: z.preprocess((value) => {
      if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return value;
      const iso = value.toISOString();
      return iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : value;
    }, z.iso.date()),
    summary: z.string().min(1).max(240),
    /** Poster first: the entry loads only after it. */
    poster: z.strictObject({ src: image(), alt: z.string() }),
    seo: seo.optional(),
  });

// ---------------------------------------------------------------------------
// Pages (about, stack, colophon): MDX in src/content/pages/.
// ---------------------------------------------------------------------------

export const pageSchema = z.strictObject({
  title: z.string().min(1),
  summary: z.string().min(1).max(240),
  seo: seo.optional(),
});

// ---------------------------------------------------------------------------
// Site: src/content/site.json. One object. The single source for positioning copy.
// ---------------------------------------------------------------------------

export const siteSchema = z.strictObject({
  name: z.string().min(1),
  headline: z.string().min(1),
  subline: z.string().min(1),
  /** The one statement of Nick's current work status. Read by the hero and the footer. */
  availability: z.string().min(1),
  email: z.email(),
  /** Shown in the footer and the nav. */
  links: z.array(link).default([]),
  description: z.string().min(1).max(170),
});

// ---------------------------------------------------------------------------
// Experience: src/content/experience.json, { "items": [...] }. Work and education on /about.
// ---------------------------------------------------------------------------

export const experienceSchema = (image: Image) => z.strictObject({
  id: slug,
  kind: z.enum(["work", "education"]),
  organisation: z.string().min(1),
  title: z.string().min(1),
  start: period,
  end: z.union([period, z.literal("present")]).optional(),
  summary: z.string().optional(),
  /** Decorative: the organisation is always written out beside it. */
  logo: image().optional(),
  order: z.number().int().nonnegative(),
});

// ---------------------------------------------------------------------------
// Stack: src/content/stack.json, { "items": [...] }. Tools on /stack.
// ---------------------------------------------------------------------------

export const stackItemSchema = (image: Image) => z.strictObject({
  id: slug,
  name: z.string().min(1),
  note: z.string().optional(),
  url: z.url({ protocol: /^https$/ }).optional(),
  /** Decorative: the tool name is always written out beside it. */
  icon: image().optional(),
  order: z.number().int().nonnegative(),
});

export type Visibility = z.infer<typeof visibility>;
export type ProjectStatus = z.infer<typeof projectStatus>;
export type SideProject =
  | (z.infer<typeof sideProjectSchema> & { redacted: false })
  | (z.infer<typeof stealthProjectSchema> & { redacted: true; status: "stealth" });
export type Site = z.infer<typeof siteSchema>;
