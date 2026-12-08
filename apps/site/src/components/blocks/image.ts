import type { ImageMetadata } from "astro";

const sources = import.meta.glob<ImageMetadata>(
  "/src/content/**/*.{avif,gif,jpeg,jpg,png,svg,webp}",
  { import: "default" },
);

export async function blockImage(src: string) {
  const load = sources[src];
  if (!load) throw new Error(`Missing MDX image "${src}"`);
  return load();
}
