export const canonicalHost = "https://www.nickcollins.co";
export const siteEnv = process.env.SITE_ENV ?? "preview";

if (siteEnv !== "production" && siteEnv !== "preview") {
  throw new Error("SITE_ENV must be production or preview");
}

export const isPreview = siteEnv === "preview";
