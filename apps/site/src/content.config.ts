import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { checkedFile } from "./content/aggregate.mjs";
import {
  experienceSchema,
  labSchema,
  pageSchema,
  playgroundItemSchema,
  projectSchema,
  sideProjectSchema,
  siteSchema,
  stackItemSchema,
  stealthProjectSchema,
} from "./content/schema";

function entries(collection: string) {
  return glob({
    base: `./src/content/${collection}`,
    pattern: "*/index.mdx",
    generateId: ({ entry }) => entry.replace(/\/index\.mdx$/, ""),
  });
}

export const collections = {
  projects: defineCollection({ loader: entries("projects"), schema: ({ image }) => projectSchema(image) }),
  labs: defineCollection({ loader: entries("labs"), schema: ({ image }) => labSchema(image) }),
  pages: defineCollection({ loader: entries("pages"), schema: pageSchema }),
  playground: defineCollection({
    loader: checkedFile("./src/content/playground.json"),
    schema: ({ image }) => playgroundItemSchema(image),
  }),
  sideProjects: defineCollection({ loader: checkedFile("./src/content/side-projects.json"), schema: sideProjectSchema }),
  stealthProjects: defineCollection({ loader: checkedFile("./src/content/stealth-projects.json"), schema: stealthProjectSchema }),
  experience: defineCollection({ loader: checkedFile("./src/content/experience.json"), schema: ({ image }) => experienceSchema(image) }),
  stack: defineCollection({ loader: checkedFile("./src/content/stack.json"), schema: ({ image }) => stackItemSchema(image) }),
  site: defineCollection({
    loader: checkedFile("./src/content/site.json", (source: string) => ({ site: JSON.parse(source) })),
    schema: siteSchema,
  }),
};
