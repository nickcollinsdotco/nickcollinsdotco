import type { Notebook, Idea, Preset } from "./types";
import { experiments, sanitizeValues } from "./registry";
export const storageKey = "nc-workbench:v1";
export const emptyNotebook: Notebook = {
  version: 1,
  favorites: [],
  presets: [],
  ideas: [],
};
export function validateNotebook(input: unknown): Notebook {
  if (!input || typeof input !== "object" || (input as Notebook).version !== 1)
    throw new Error("This is not a Workbench v1 backup.");
  const data = input as Notebook;
  if (
    !Array.isArray(data.favorites) ||
    !Array.isArray(data.presets) ||
    !Array.isArray(data.ideas)
  )
    throw new Error("The backup is missing notebook data.");
  const isText = (v: unknown): v is string =>
    typeof v === "string" && v.length <= 20000;
  const presets = data.presets
    .filter(
      (p): p is Preset =>
        !!p &&
        isText(p.id) &&
        isText(p.name) &&
        isText(p.createdAt) &&
        experiments.some((e) => e.id === p.experimentId),
    )
    .map((p) => ({
      id: p.id,
      name: p.name.slice(0, 80),
      createdAt: p.createdAt,
      experimentId: p.experimentId,
      values: sanitizeValues(
        experiments.find((e) => e.id === p.experimentId)!,
        p.values,
      ),
    }));
  const ideas = data.ideas
    .filter(
      (i): i is Idea =>
        !!i &&
        isText(i.id) &&
        isText(i.title) &&
        isText(i.brief) &&
        isText(i.reference) &&
        isText(i.createdAt) &&
        ["Idea", "Exploring", "Built"].includes(i.status),
    )
    .map((i) => ({
      id: i.id,
      title: i.title.slice(0, 120),
      brief: i.brief,
      reference: i.reference.slice(0, 2000),
      status: i.status,
      createdAt: i.createdAt,
    }));
  return {
    version: 1,
    favorites: data.favorites.filter(
      (id) => typeof id === "string" && experiments.some((e) => e.id === id),
    ),
    presets: presets.slice(0, 1000),
    ideas: ideas.slice(0, 1000),
  };
}
export function readNotebook(): Notebook {
  const value = localStorage.getItem(storageKey);
  return value
    ? validateNotebook(JSON.parse(value))
    : structuredClone(emptyNotebook);
}
export function mergeNotebooks(a: Notebook, b: Notebook): Notebook {
  const merge = <T extends { id: string }>(x: T[], y: T[]) => [
    ...new Map([...x, ...y].map((v) => [v.id, v])).values(),
  ];
  return {
    version: 1,
    favorites: [...new Set([...a.favorites, ...b.favorites])],
    presets: merge(a.presets, b.presets),
    ideas: merge(a.ideas, b.ideas),
  };
}
export function download(name: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function shareUrl(id: string, values: unknown, stage = false) {
  return `${location.href.split("#")[0]}#/${stage ? "stage" : "component"}/${id}?v=${encodeURIComponent(JSON.stringify(values))}`;
}
