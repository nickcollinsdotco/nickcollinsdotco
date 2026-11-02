import type { Experiment, Values } from "./types";

const modules = import.meta.glob<{ default: Experiment }>(
  "../experiments/*/meta.ts",
  { eager: true },
);
export const experiments = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.id.localeCompare(b.id));
const source = import.meta.glob<string>("../experiments/*/*.{tsx,css}", {
  query: "?raw",
  import: "default",
  eager: true,
});
import sharedTypes from "./types.ts?raw";
export function sourcesFor(id: string) {
  return Object.entries(source)
    .filter(([path]) => path.includes(`/${id}/`))
    .map(([path, content]) => ({
      name: path.split("/").pop()!,
      content: content.replace("../../lib/types", "./types"),
    }))
    .concat({ name: "types.ts", content: sharedTypes });
}
export const defaultsFor = (experiment: Experiment): Values =>
  Object.fromEntries(experiment.controls.map((c) => [c.key, c.default]));
export function sanitizeValues(experiment: Experiment, input: unknown): Values {
  const values = defaultsFor(experiment);
  if (!input || typeof input !== "object") return values;
  for (const control of experiment.controls) {
    const value = (input as Values)[control.key];
    if (
      control.type === "range" &&
      typeof value === "number" &&
      Number.isFinite(value)
    )
      values[control.key] = Math.min(control.max, Math.max(control.min, value));
    if (control.type === "toggle" && typeof value === "boolean")
      values[control.key] = value;
    if (control.type === "text" && typeof value === "string")
      values[control.key] = value.slice(0, 160);
    if (
      control.type === "color" &&
      typeof value === "string" &&
      /^#[0-9a-f]{6}$/i.test(value)
    )
      values[control.key] = value;
    if (
      control.type === "select" &&
      typeof value === "string" &&
      control.options.includes(value)
    )
      values[control.key] = value;
  }
  return values;
}
