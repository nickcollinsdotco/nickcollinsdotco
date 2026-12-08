import { held } from "../../../../scripts/migrate/import/projects.mjs";

export const playgroundGap = {
  path: "/playground",
  reason: "The playground file shape awaits the owner's decision.",
};

export function heldProjectGaps(map) {
  const targets = new Set(map.rows.filter(row => row.disposition === "redirect").map(row => row.to));
  return new Map(Object.keys(held).map(slug => "/projects#" + slug)
    .filter(target => targets.has(target))
    .map(target => [target, "D15 withholds the card until a cleared image is supplied."]));
}
