import { collection, config, fields, singleton } from "@keystatic/core";
import { block, repeating, wrapper } from "@keystatic/core/content-components";

const content = "src/content";
const projectDirectory = `${content}/projects`;
const labDirectory = `${content}/labs`;
const playgroundDirectory = `${content}/playground`;
const experienceDirectory = `${content}/experience`;
const stackDirectory = `${content}/stack`;

const required = (label: string, max?: number) => fields.text({
  label,
  validation: { isRequired: true, length: { max } },
});
const text = (label: string, max?: number) => fields.text({ label, validation: { length: { max } } });
const number = (label: string, min = 0) => fields.integer({ label, defaultValue: min, validation: { min, isRequired: true } });

function select<const Value extends string>(label: string, values: readonly Value[], defaultValue: Value) {
  return fields.select({
    label,
    options: values.map((value) => ({ value, label: value || "None" })),
    defaultValue,
  });
}

function optionalSelect<const Value extends string>(label: string, values: readonly Value[]) {
  const field = select(label, ["", ...values], "");
  return { ...field, serialize: (value: Value | "") => ({ value: value || undefined }) };
}

const slugPattern = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const id = () => fields.text({ label: "ID", validation: { isRequired: true, pattern: { regex: slugPattern } } });
function period(label: string, end = false, isRequired = false) {
  const expression = end ? "\\d{4}(?:-Q[1-4])?|present" : "\\d{4}(?:-Q[1-4])?";
  return fields.text({
    label,
    validation: { isRequired, pattern: { regex: new RegExp(`^(?:${expression})${isRequired ? "" : "?"}$`) } },
  });
}
const https = (label: string, isRequired = false) => {
  const field = fields.url({ label, validation: { isRequired } });
  return {
    ...field,
    validate(value: string | null) {
      if (value !== null && !URL.canParse(value.startsWith("https://") ? value : "")) {
        throw new Error(`${label} must be an HTTPS URL`);
      }
      return field.validate(value);
    },
  };
};
const link = () => fields.object({
  label: required("Label"),
  href: fields.text({
    label: "Address",
    validation: { isRequired: true, pattern: { regex: /^(?:\/(?!\/)|https:\/\/[^\s]+|mailto:)/ } },
  }),
});
const links = () => fields.array(link(), { label: "Links", itemLabel: (value) => value.fields.label.value });
const words = (label: string, item: string) => fields.array(required(item), { label, itemLabel: (value) => value.value });
const visibility = () => select("Visibility", ["public", "unlisted", "delisted"], "unlisted");
const seo = () => fields.object({ title: text("SEO title", 70), description: text("SEO description", 170) }, { label: "SEO" });
const image = (label: string, directory: string, isRequired = true) => fields.image({
  label,
  directory,
  publicPath: `/${directory}`,
  validation: { isRequired },
});
const alt = () => {
  const field = text("Alternative text");
  return { ...field, serialize: (value: string) => ({ value }) };
};

const components = (directory: string) => ({
  Rail: block({
    label: "Rail",
    schema: {
      role: text("Role"),
      team: text("Team (roles only)"),
      timeline: text("Timeline"),
      stats: fields.array(fields.object({ value: required("Value"), label: required("Label") }), {
        label: "Stats",
        itemLabel: (value) => value.fields.label.value,
      }),
    },
  }),
  Decision: wrapper({ label: "Decision", schema: { title: required("Title"), choice: text("Choice") } }),
  SkimDeep: wrapper({ label: "Skim and deep", schema: { summary: text("Summary") } }),
  TokenStrip: block({
    label: "Token strip",
    schema: {
      tokens: fields.array(fields.object({ name: required("Name"), value: required("Value") }), {
        label: "Tokens",
        itemLabel: (value) => value.fields.name.value,
      }),
    },
  }),
  Figure: block({
    label: "Figure",
    schema: { src: image("Image", directory), alt: alt(), caption: text("Caption") },
  }),
  Gallery: repeating({ label: "Gallery", children: "Figure", schema: {} }),
  Video: block({
    label: "Video",
    schema: {
      src: https("Video URL", true),
      poster: image("Poster", directory),
      caption: text("Caption"),
    },
  }),
  Compare: block({
    label: "Compare",
    schema: {
      before: image("Before image", directory),
      beforeAlt: text("Before description"),
      after: image("After image", directory),
      afterAlt: text("After description"),
    },
  }),
  Embed: block({ label: "Lab embed", schema: { lab: required("Lab slug") } }),
});
const body = (directory: string) => fields.mdx({ label: "Body", components: components(directory), options: { image: false } });
const title = () => fields.slug({
  name: { label: "Title", validation: { isRequired: true } },
  slug: { validation: { pattern: { regex: slugPattern } } },
});

export default config({
  storage: { kind: "local" },
  collections: {
    projects: collection({
      label: "Projects",
      slugField: "title",
      path: `${projectDirectory}/*/`,
      format: { contentField: "body" },
      schema: {
        title: title(),
        kind: select("Kind", ["case-study", "card"], "card"),
        study: optionalSelect("Study", ["overview", "deep-dive", "standalone"]),
        overview: fields.relationship({ label: "Overview", collection: "projects" }),
        draft: select("Draft", ["v0", "final"], "final"),
        status: select("Status", ["shipped", "wip", "cancelled", "on-hold", "info"], "wip"),
        featured: fields.checkbox({ label: "Featured" }),
        visibility: visibility(),
        order: number("Order", 1),
        timeline: fields.object({ start: period("Start"), end: period("End", true) }, { label: "Timeline" }),
        client: text("Client"),
        role: text("Role"),
        team: text("Team (roles only)"),
        platform: text("Platform"),
        category: text("Category"),
        tags: words("Tags", "Tag"),
        skills: words("Skills", "Skill"),
        summary: required("Summary", 240),
        thumbnail: fields.object({
          src: image("Image", projectDirectory),
          alt: alt(),
          video: https("Video URL"),
          poster: image("Video poster", projectDirectory, false),
        }, { label: "Thumbnail" }),
        links: links(),
        seo: seo(),
        body: body(projectDirectory),
      },
    }),
    pages: collection({
      label: "Pages",
      slugField: "title",
      path: `${content}/pages/*/`,
      format: { contentField: "body" },
      schema: { title: title(), summary: required("Summary", 240), seo: seo(), body: body(`${content}/pages`) },
    }),
    labs: collection({
      label: "Labs",
      slugField: "title",
      path: `${labDirectory}/*/`,
      format: { contentField: "body" },
      schema: {
        title: title(),
        kind: select("Kind", ["experiment", "tool", "component", "external"], "external"),
        visibility: visibility(),
        question: required("Question", 160),
        presets: fields.array(fields.object({
          id: id(),
          label: required("Label"),
          query: text("Query"),
        }), { label: "Presets", itemLabel: (value) => value.fields.label.value }),
        entry: fields.object({
          type: select("Type", ["island", "iframe", "url"], "url"),
          target: required("Target"),
        }, { label: "Entry" }),
        tags: words("Tags", "Tag"),
        date: fields.date({ label: "Date", validation: { isRequired: true } }),
        summary: required("Summary", 240),
        poster: fields.object({ src: image("Image", labDirectory), alt: alt() }, { label: "Poster" }),
        seo: seo(),
        body: body(labDirectory),
      },
    }),
  },
  singletons: {
    site: singleton({
      label: "Site",
      path: `${content}/site`,
      format: "json",
      schema: {
        name: required("Name"),
        headline: required("Headline"),
        subline: required("Subline"),
        availability: required("Availability"),
        email: fields.text({ label: "Email", validation: { isRequired: true, pattern: { regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ } } }),
        links: links(),
        description: required("Description", 170),
      },
    }),
    experience: singleton({
      label: "Experience",
      path: `${content}/experience`,
      format: "json",
      schema: {
        items: fields.array(fields.object({
          id: id(),
          kind: select("Kind", ["work", "education"], "work"),
          organisation: required("Organisation"),
          title: required("Title"),
          start: period("Start", false, true),
          end: period("End", true),
          summary: text("Summary"),
          logo: image("Logo", experienceDirectory, false),
          order: number("Order"),
        }), { label: "Items", slugField: "id", itemLabel: (value) => value.fields.title.value }),
      },
    }),
    stack: singleton({
      label: "Stack",
      path: `${content}/stack`,
      format: "json",
      schema: {
        items: fields.array(fields.object({
          id: id(),
          name: required("Name"),
          note: text("Note"),
          url: https("URL"),
          icon: image("Icon", stackDirectory, false),
          order: number("Order"),
        }), { label: "Items", slugField: "id", itemLabel: (value) => value.fields.name.value }),
      },
    }),
    sideProjects: singleton({
      label: "Side projects",
      path: `${content}/side-projects`,
      format: "json",
      schema: {
        items: fields.array(fields.object({
          id: id(),
          name: required("Name"),
          status: select("Status", ["live", "beta", "alpha", "wip"], "wip"),
          url: https("URL"),
          oneLiner: required("One-liner", 120),
          order: number("Order"),
        }), { label: "Items", itemLabel: (value) => value.fields.name.value }),
      },
    }),
    stealthProjects: singleton({
      label: "Stealth projects",
      path: `${content}/stealth-projects`,
      format: "json",
      schema: {
        items: fields.array(fields.object({
          id: id(),
          name: required("Name"),
          mask: required("Mask", 40),
          order: number("Order"),
        }), { label: "Items", itemLabel: (value) => value.fields.name.value }),
      },
    }),
    playground: singleton({
      label: "Playground",
      path: `${content}/playground`,
      format: "json",
      schema: {
        items: fields.array(fields.object({
          id: id(),
          title: required("Title"),
          alt: alt(),
          project: fields.relationship({ label: "Project", collection: "projects" }),
          media: fields.object({
            src: image("Still image", playgroundDirectory),
            video: https("Video URL"),
          }, { label: "Media" }),
          featured: fields.checkbox({ label: "Featured" }),
          visibility: select("Visibility", ["public", "delisted"], "public"),
          order: number("Order"),
          keep: fields.checkbox({ label: "Keep", defaultValue: true }),
        }), { label: "Items", slugField: "id", itemLabel: (value) => value.fields.title.value }),
      },
    }),
  },
});
