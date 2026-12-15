// Collects assertion counts and failures. A failure is identified by page and "check:rule".
export const CHECKS = ["smoke", "indexing", "axe", "keyboard", "touch", "links"];

export function recorder() {
  const counts = Object.fromEntries(CHECKS.map((check) => [check, 0]));
  const failures = new Map();

  function fail(page, id, selector, detail, variant) {
    const key = [page, id, selector, detail].join("\n");
    const failure = failures.get(key) ?? { page, id, selector, detail, variants: [] };
    if (variant && !failure.variants.includes(variant)) failure.variants.push(variant);
    failures.set(key, failure);
  }

  return {
    counts,
    failures: () => [...failures.values()],
    fail,
    /** Binds a page and viewport. `expect` counts one assertion and records it when false. */
    on(page, variant = "") {
      return {
        expect(id, ok, selector = "", detail = "") {
          counts[id.split(":")[0]] += 1;
          if (!ok) fail(page, id, selector, detail, variant);
          return Boolean(ok);
        },
      };
    },
  };
}

/**
 * Splits failures into unexpected and known, and lists what is wrong with the known-failures
 * file itself: invalid entries and entries that no longer fail.
 */
export function applyKnown(failures, entries, pages) {
  const problems = [];
  const valid = [];
  for (const [index, entry] of entries.entries()) {
    const label = "Known failure " + (index + 1) + " (" + entry.check + " on " + entry.page + ")";
    const missing = ["check", "page", "reason", "owner"].filter((key) =>
      typeof entry[key] !== "string" || !entry[key].trim());
    if (missing.length) problems.push(label + " is invalid: no " + missing.join(", "));
    else if (!CHECKS.includes(entry.check.split(":")[0]) || !entry.check.split(":")[1]) {
      problems.push(label + ' is invalid: check must be "<check>:<rule>"');
    } else valid.push({ entry, label });
  }

  const matches = (entry, failure) => entry.check === failure.id && (entry.page === "*" || entry.page === failure.page);
  for (const { entry, label } of valid) {
    // A "*" entry means every built page fails it. Once one page passes, narrow or delete it.
    const targets = entry.page === "*" ? pages : [entry.page];
    const passing = targets.filter((page) => !failures.some((f) => f.page === page && f.id === entry.check));
    if (passing.length) {
      problems.push(label + " now passes on " + passing.join(", ") +
        (entry.page === "*" && passing.length < pages.length ? ": list the pages that still fail" : ": delete it"));
    }
  }

  const known = [];
  const unexpected = [];
  for (const failure of failures) {
    const match = valid.find(({ entry }) => matches(entry, failure));
    if (match) known.push({ ...failure, reason: match.entry.reason, owner: match.entry.owner });
    else unexpected.push(failure);
  }
  return { known, unexpected, problems };
}
