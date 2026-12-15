// npm run test:e2e. Set E2E_PAGES=/a,/b to limit the browser checks, E2E_HEADED=1 to watch.
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dist } from "../../scripts/budgets.mjs";
import { applyKnown, CHECKS } from "./record.mjs";
import { runSuite } from "./suite.mjs";

const json = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const only = process.env.E2E_PAGES?.split(",");

const result = await runSuite({
  dist,
  contentDir: fileURLToPath(new URL("../../src/content/", import.meta.url)),
  redirectMap: await json("../../../../docs/rebuild/redirect-map.json"),
  only,
  headed: process.env.E2E_HEADED === "1",
  log: (line) => console.log(line),
});
const entries = await json("./known-failures.json");
// A filtered run cannot tell whether an entry for a skipped page still fails.
const applicable = only ? entries.filter(({ page }) => page === "*" || only.includes(page)) : entries;
const { known, unexpected, problems } = applyKnown(result.failures, applicable, result.pages);
const passed = unexpected.length === 0 && problems.length === 0;

const rows = CHECKS.map((check) => ({
  check,
  assertions: result.counts[check],
  failures: unexpected.filter(({ id }) => id.startsWith(check + ":")).length,
  known: known.filter(({ id }) => id.startsWith(check + ":")).length,
}));
const describe = ({ page, id, selector, detail, variants }) =>
  [page, id, selector, detail, variants.length ? "[" + variants.join("; ") + "]" : ""].filter(Boolean).join(" · ");
const code = (value) => "`" + String(value).replaceAll("`", "'") + "`";
const list = (items) => items.length ? items : ["None."];
const markdown = [
  "## End-to-end: " + (passed ? "pass" : "FAIL"),
  "",
  result.pages.length + " pages, " + (result.durationMs / 1000).toFixed(1) + " s.",
  "",
  "| Check | Assertions | Failures | Known |",
  "| --- | ---: | ---: | ---: |",
  ...rows.map((row) => "| " + [row.check, row.assertions, row.failures, row.known].join(" | ") + " |"),
  "",
  "### Failures",
  "",
  ...list([...problems.map((problem) => "- " + problem), ...unexpected.map((failure) => "- " + code(describe(failure)))]),
  "",
  "### Known failures",
  "",
  ...list(known.map((failure) => "- " + code(describe(failure)) + " (" + failure.owner + ": " + failure.reason + ")")),
  "",
  "### External URLs (not fetched)",
  "",
  ...list(result.external.map((url) => "- " + code(url))),
  "",
].join("\n");

const reports = new URL("../../dist-report/", import.meta.url);
await mkdir(reports, { recursive: true });
await writeFile(new URL("e2e.json", reports), JSON.stringify({
  passed, pages: result.pages, durationMs: result.durationMs, checks: rows,
  problems, failures: unexpected, known, external: result.external,
}, null, 2) + "\n");
await writeFile(new URL("e2e.md", reports), markdown);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown);

console.table(rows);
console.log(result.pages.length + " pages in " + (result.durationMs / 1000).toFixed(1) + " s, " + known.length + " known failures");
for (const problem of problems) console.error(problem);
for (const failure of unexpected) console.error(describe(failure));
if (!passed) process.exitCode = 1;
