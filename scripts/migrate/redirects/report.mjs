import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { outputRoot } from "../export/common.mjs";

export const resultsFile = env => join(dirname(outputRoot()), "redirects", env + ".json");
export const fingerprint = map => createHash("sha256").update(JSON.stringify(map)).digest("hex");
export const outcomes = ["pass", "expected difference", "open", "skipped", "fail"];
export function summarize(results) {
  return outcomes.map(label => results.filter(r => r.result === label).length + " " + label).join(" / ");
}

const redirects = "https://developers.cloudflare.com/workers/static-assets/redirects/";
const html = "https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/";
const source = "https://github.com/cloudflare/workers-sdk/blob/5719ac1f935cccc5e6c52276a6d1ad9d2ae9c3da/packages/workers-shared/asset-worker/src/";
const code = value => "`" + value + "`";
const groups = ["keep", "redirect", "gone", "never-public", "pending-nick"];

export function render(map) {
  const { rows, templates, settings, newRoutes } = map;
  const group = name => rows.filter(r => !r.alias && r.disposition === name);
  const concrete = rows.filter(r => !r.alias && r.rule && r.mechanism !== "cloudflare-rule").length;
  const lines = [
    "# URL dispositions", "",
    `${concrete + templates.length} manifest entries = ${concrete} concrete paths + ${templates.length} template (${code(templates[0].path)}). ${templates[0].note} Base counts include the apex and the additional system paths. The JSON records Framer's sitemap and robots observations. An empty observation is unknown.`, "",
    ...groups.map(name => `- **${group(name).length}** ${name}`), "",
    `${rows.filter(r => r.alias).length} generated slash aliases bring the map to ${rows.length} rows, including ${rows.filter(r => r.disposition === "redirect").length} redirects.`, "",
    "## Settings", "",
    "Cloudflare Workers Static Assets and Astro:", "", "```json", JSON.stringify(settings, null, 2), "```", "",
    "## Gate A decisions", "",
    "- Approve the listed card redirects to matching IDs on the projects index, subject to the two Skilling choices below?",
    ...rows.filter(r => !r.alias && r.alternative).map(r => `- Drop the ${code(r.path.split("/").pop())} card and redirect its old URL to ${code(r.alternative.to)}?`),
    ...group("pending-nick").flatMap(r => [
      `- Is the project at ${code(r.path)} confidential (private if yes, eligible for delisting if no)?`,
      `- Should ${code(r.path)} return 404 after cutover? If no, specify its approved destination.`,
    ]), "",
    "**Status proposal for review.** Use 308 for new redirects because the moves are permanent and 308 preserves the request method, consistent with D1 and the existing invoice redirect.", "",
  ];
  for (const name of groups) {
    lines.push("## " + name, "", "| Old URL | Rebuild |", "|---|---|");
    for (const r of group(name)) {
      const result = r.rewriteStatus ? `Rewrite to ${code(r.to)} with ${r.rewriteStatus}, expect HTTP ${r.status}` : r.to ? `${r.status} → ${code(r.to)}` : r.note ?? String(r.status);
      lines.push(`| ${code(r.path)} | ${result} |`);
    }
    lines.push("");
  }
  lines.push("## Route reservations", "",
    "Checked against every manifest path. The CMS template describes project routing and is not a literal Skilling page. The sitemap itself exists on Framer, outside the manifest URL list.", "",
    "| Path | Use | Collisions |", "|---|---|---|",
    ...newRoutes.map(r => `| ${code(r.path)} | ${r.note} | ${r.collisions.join(", ") || "None"} |`), "",
    "## Candidate `_redirects`", "",
    "Apply at the assets layer after Gate A. On preview, use 307 for redirects marked for confirmation, including their slash aliases. Configure apex → www separately as a hostname redirect that preserves path and query. Publish a root `404.html` with `not_found_handling = \"404-page\"` for unknown paths. Exclude `/404` from the sitemap and verify the literal route returns 404 on preview.", "",
    "```text", ...rows.filter(r => r.mechanism === "_redirects").map(r => `${r.path} ${r.to} ${r.rewriteStatus ?? r.status}`), "```", "",
    "## Open technical questions", "",
    "- **404 verification.** Before Gate A, GET and HEAD must return 404 without Location for /404 and /404.html. Verify that /404/ first redirects with 308 to /404.",
    `- **Fragments — verified.** A destination may include a fragment. Each approved card needs its slug as an HTML ID on the projects index. [Cloudflare redirects](${redirects})`,
    `- **Dotted slug — verified in the matcher.** Exact source paths use a literal pathname lookup. A dot inside a segment is ordinary text. The asset handler also looks up the exact pathname and HTML variants. The old Onboarding URL needs only a redirect. End-to-end behavior for this slug is unverified until preview. [Matcher](${source}utils/rules-engine.ts) · [Asset handler](${source}handler.ts)`,
    `- **Trailing slash — verified.** Framer HEAD on 2026-12-08 returned 200 for ${code("/about")} and 308 to ${code("/about")} for ${code("/about/")}. Pin ${code('assets.html_handling = "drop-trailing-slash"')}. Cloudflare documents a 307 for automatic normalization. The candidate includes exact slash rules. [Cloudflare HTML handling](${html})`,
    `- **Case and query — verified for literal sources.** Matching uses the case-sensitive pathname. Query parameters cannot select a rule. The handler retains the incoming query unless the destination sets one, and puts the fragment last. [Cloudflare redirects](${redirects}) · [Matcher](${source}utils/rules-engine.ts) · [Asset handler](${source}handler.ts)`,
    `- **Asset precedence — verified.** A matching redirect wins even when the asset exists, including for ${code("/portfolio")}. Worker-served requests bypass these asset rules. [Cloudflare redirects](${redirects})`, "",
    "## Reproduce", "",
    "```sh", "node scripts/migrate/redirects/build.mjs", "node scripts/migrate/redirects/check.mjs --completeness",
    "node scripts/migrate/redirects/check.mjs --self-test",
    "node scripts/migrate/redirects/check.mjs --base https://www.nickcollins.co --env framer",
    "node scripts/migrate/redirects/build.mjs", "```", "",
    "Repeat the probe with the preview origin and --env preview before Gate A, and --env production at cutover.", "");
  for (const env of ["framer", "preview", "production"]) {
    const file = resultsFile(env);
    if (!existsSync(file)) continue;
    const run = JSON.parse(readFileSync(file));
    if (run.mapDigest !== fingerprint(map)) continue;
    lines.push("## Probe results (" + env + ")", "", run.base + " on " + run.date, "", summarize(run.results), "");
    for (const label of ["open", "fail"]) {
      const items = run.results.filter(r => r.result === label);
      if (items.length) lines.push("### " + label, "", ...items.map(r => "- " + code(r.path) + " " + r.observed), "");
    }
  }
  return lines.join("\n");
}
