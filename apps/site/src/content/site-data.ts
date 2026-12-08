import { getCollection, getEntry } from "astro:content";

export async function siteSettings() {
  const settings = await getEntry("site", "site");
  if (!settings) throw new Error("Missing site settings");
  return settings.data;
}

export async function listedProjects() {
  const entries = await getCollection("projects", ({ data }) => data.visibility === "public");
  return entries.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

export async function sideProjects() {
  return (await getCollection("sideProjects")).map(({ data }) => data).sort((a, b) => a.order - b.order);
}
