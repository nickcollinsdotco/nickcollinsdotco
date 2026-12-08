export const xmlDeclaration = '<?xml version="1.0" encoding="UTF-8"?>';
export const sitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";

/** @param {string} text */
export function escapeMarkup(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
