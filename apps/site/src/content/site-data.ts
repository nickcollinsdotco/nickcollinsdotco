import { getCollection, getEntry } from "astro:content";
import type { SideProject } from "./schema";

export async function siteSettings() {
  const settings = await getEntry("site", "site");
  if (!settings) throw new Error("Missing site settings");
  return settings.data;
}

export async function listedProjects() {
  const entries = await getCollection("projects", ({ data }) => data.visibility === "public");
  return entries.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

export async function sideProjects(): Promise<SideProject[]> {
  const [publicRows, stealthRows] = await Promise.all([
    getCollection("sideProjects"),
    getCollection("stealthProjects"),
  ]);
  const projects: SideProject[] = [
    ...publicRows.map(({ data }) => ({ ...data, redacted: false as const })),
    ...stealthRows.map(({ data }) => ({ ...data, redacted: true as const, status: "stealth" as const })),
  ];

  const ids = new Set<string>();
  const orders = new Set<number>();
  for (const { id, order } of projects) {
    if (ids.has(id)) throw new Error(`Duplicate side project ID "${id}"`);
    if (orders.has(order)) throw new Error(`Duplicate side project order ${order}`);
    ids.add(id);
    orders.add(order);
  }
  return projects.sort((a, b) => a.order - b.order);
}
