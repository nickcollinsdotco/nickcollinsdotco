import { canonicalHost, isPreview } from "../integrations/site.mjs";

export function GET() {
  const rules = isPreview ? "Disallow: /" : `Allow: /\nSitemap: ${canonicalHost}/sitemap.xml`;
  return new Response(`User-agent: *\n${rules}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
