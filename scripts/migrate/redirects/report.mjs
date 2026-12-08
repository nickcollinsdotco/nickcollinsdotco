const redirects = "https://developers.cloudflare.com/workers/static-assets/redirects/";
const html = "https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/";
const source = "https://github.com/cloudflare/workers-sdk/blob/5719ac1f935cccc5e6c52276a6d1ad9d2ae9c3da/packages/workers-shared/asset-worker/src/";
const code = value => "`" + value + "`";
const groups = ["keep", "redirect", "gone", "never-public", "pending-nick", "unresolved"];

export function render({ rows, newRoutes }) {
  const group = name => rows.filter(r => r.disposition === name);
  const lines = [
    "# URL dispositions", "",
    `${rows.length - 1} inventory entries and one apex redirect. The JSON records Framer's sitemap and robots observations. An empty observation is unknown.`, "",
    ...groups.map(name => `- **${group(name).length}** ${name}`), "",
    "## Gate A decisions", "",
    "- Approve the listed card redirects to matching IDs on the projects index, subject to the two Skilling choices below?",
    ...rows.filter(r => r.alternative).map(r => `- Drop the ${code(r.path.split("/").pop())} card and redirect its old URL to ${code(r.alternative.to)}?`),
    ...group("pending-nick").flatMap(r => [
      `- Is the project at ${code(r.path)} confidential (private if yes, eligible for delisting if no)?`,
      `- Should ${code(r.path)} return 404 after cutover? If no, specify its approved destination.`,
    ]), "",
    "**Status proposal for review.** Use 308 for new redirects because the moves are permanent and 308 preserves the request method, consistent with D1 and the existing invoice redirect.", "",
  ];
  for (const name of groups) {
    lines.push("## " + name, "", "| Old URL | Rebuild |", "|---|---|");
    for (const r of group(name)) {
      const result = r.to ? `${r.status} → ${code(r.to)}` : r.note ?? String(r.status);
      lines.push(`| ${code(r.path)} | ${result} |`);
    }
    lines.push("");
  }
  lines.push("## Route reservations", "",
    "Checked against every manifest path. The CMS template describes project routing and is not a literal Skilling page. The sitemap itself exists on Framer, outside the manifest URL list.", "",
    "| Path | Use | Collisions |", "|---|---|---|",
    ...newRoutes.map(r => `| ${code(r.path)} | ${r.note} | ${r.collisions.join(", ") || "None"} |`), "",
    "## Candidate `_redirects`", "",
    "Apply at the assets layer after Gate A. Configure apex → www separately as a hostname redirect that preserves path and query. Publish a root `404.html` with `not_found_handling = \"404-page\"` for unknown paths. Exclude `/404` from the sitemap and verify the literal route returns 404 on preview.", "",
    "```text", ...rows.filter(r => r.mechanism === "_redirects").map(r => `${r.path} ${r.to} ${r.status}`), "```", "",
    "## Open technical questions", "",
    "- **Literal /404 — unverified on preview.** HTML handling may resolve this path to the root 404.html as an ordinary 200 asset. Test it separately from unknown paths. If it returns 200, serve the literal path with a Worker returning HTTP 404.",
    `- **Fragments — verified.** A destination may include a fragment. Each approved card needs its slug as an HTML ID on the projects index. [Cloudflare redirects](${redirects})`,
    `- **Dotted slug — verified in the matcher.** Exact source paths use a literal pathname lookup. A dot inside a segment is ordinary text. The asset handler also looks up the exact pathname and HTML variants. The old Onboarding URL needs only a redirect. End-to-end behavior for this slug is unverified until preview. [Matcher](${source}utils/rules-engine.ts) · [Asset handler](${source}handler.ts)`,
    `- **Trailing slash — verified.** Framer HEAD on 2026-12-08 returned 200 for ${code("/about")} and 308 to ${code("/about")} for ${code("/about/")}. Pin ${code('assets.html_handling = "drop-trailing-slash"')}. Cloudflare documents a 307 for automatic normalization. Exact code parity requires an explicit 308 slash rule if approved. [Cloudflare HTML handling](${html})`,
    `- **Case and query — verified for literal sources.** Matching uses the case-sensitive pathname. Query parameters cannot select a rule. The handler retains the incoming query unless the destination sets one, and puts the fragment last. [Cloudflare redirects](${redirects}) · [Matcher](${source}utils/rules-engine.ts) · [Asset handler](${source}handler.ts)`,
    `- **Asset precedence — verified.** A matching redirect wins even when the asset exists, including for ${code("/portfolio")}. Worker-served requests bypass these asset rules. [Cloudflare redirects](${redirects})`, "",
    "## Reproduce", "",
    "```sh", "node scripts/migrate/redirects/build.mjs", "node scripts/migrate/redirects/check.mjs --completeness",
    "node scripts/migrate/redirects/check.mjs --base https://www.nickcollins.co", "```", "",
    "The live check compares the rebuild contract with Framer, so card redirects and other new moves should fail there. Draft paths are skipped on the live host. Pending decisions are observed without a pass verdict. On 2026-12-08, 13 checks passed (including invoice and apex), 24 new redirects still served 200, and four rows had open decisions. The literal CMS template returned 404. The apex is a separate production check at cutover. Use the preview origin to test draft 404s before then.", "");
  return lines.join("\n");
}
