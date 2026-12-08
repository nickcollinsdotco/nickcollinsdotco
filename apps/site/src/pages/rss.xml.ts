import { listedProjects, siteSettings } from "../content/site-data";
import { canonicalHost } from "../integrations/site.mjs";
import { escapeMarkup, xmlDeclaration } from "../integrations/xml.mjs";

function timelineOrder(timeline?: { start: string; end?: string }) {
  const period = timeline?.end ?? timeline?.start ?? "";
  return /^\d{4}$/.test(period) ? period + "-Q4" : period;
}

export async function GET() {
  const [site, projects] = await Promise.all([siteSettings(), listedProjects()]);
  const studies = projects.filter(({ data }) => data.kind === "case-study");
  studies.sort((a, b) => timelineOrder(b.data.timeline).localeCompare(timelineOrder(a.data.timeline)) ||
    a.id.localeCompare(b.id));
  const items = studies.map(({ id, data }) => {
    const url = escapeMarkup(new URL("/projects/" + id, canonicalHost).href);
    return `<item><title>${escapeMarkup(data.title)}</title><description>${escapeMarkup(data.summary)}</description><link>${url}</link><guid>${url}</guid></item>`;
  });
  return new Response([
    xmlDeclaration,
    '<rss version="2.0"><channel>',
    `<title>${escapeMarkup(site.name)}</title>`,
    `<link>${canonicalHost}/</link>`,
    `<description>${escapeMarkup(site.description)}</description>`,
    ...items,
    "</channel></rss>",
    "",
  ].join("\n"), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
