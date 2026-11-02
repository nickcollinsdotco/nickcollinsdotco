import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("library filters, search, favorites and live demos", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await expect(page.locator(".experiment-card")).toHaveCount(6);
  await page.getByRole("button", { name: "Cards", exact: true }).click();
  await expect(page.locator(".experiment-card")).toHaveCount(2);
  await page.getByLabel("Search experiments").fill("budget");
  await expect(page.locator(".experiment-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Favorite Budget pulse", exact: true })
    .click();
  await page.reload();
  await page.getByRole("button", { name: /Favorites/ }).click();
  await expect(page.locator(".experiment-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await expect(page.locator(".budget-amount")).toContainText("409.60");
  expect(errors).toEqual([]);
});
test("settings save, survive reload, share, and reset", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./#/component/budget-pulse");
  await page.getByLabel("Card title").fill("My agent budget");
  await page
    .getByRole("slider", { name: "Budget used", exact: true })
    .fill("82");
  await page
    .getByRole("button", { name: "Save variation", exact: true })
    .click();
  await page.getByLabel("Name your variation").fill("Lime at 82");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save variation", exact: true })
    .click();
  await page.reload();
  await page
    .getByLabel("Load saved variation")
    .selectOption({ label: "Lime at 82" });
  await expect(page.getByLabel("Card title")).toHaveValue("My agent budget");
  await expect(
    page.getByRole("slider", { name: "Budget used", exact: true }),
  ).toHaveValue("82");
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(url).pathname).toBe("/lab/");
  const fresh = await context.newPage();
  await fresh.goto(url);
  await expect(fresh.getByLabel("Card title")).toHaveValue("My agent budget");
  await fresh.getByRole("link", { name: "Presentation mode" }).click();
  await expect(fresh.locator(".budget-demo")).toContainText("My agent budget");
  await expect(fresh.locator(".sidebar")).toHaveCount(0);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(
    page.getByRole("slider", { name: "Budget used", exact: true }),
  ).toHaveValue("64");
  await page.getByRole("button", { name: "Source", exact: true }).click();
  await expect(page.locator("pre")).toContainText(
    "export default function BudgetPulse",
  );
});
test("idea notebook edits, exports and restores without duplicates", async ({
  page,
}) => {
  await page.goto("./#/ideas");
  await page
    .getByRole("button", { name: "Capture an idea", exact: true })
    .click();
  await page.getByLabel("Give it a name").fill("Timeline card");
  await page
    .getByLabel("What should it do and feel like?")
    .fill("Scrub an activity timeline with a soft spring.");
  await page
    .getByLabel("Reference link or local file path")
    .fill("workbench/Inspo/UI Cards/@yurygok (37).jpg");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Timeline card" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit idea" }).click();
  await page.getByLabel("Status", { exact: true }).selectOption("Exploring");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const file = await wait;
  const backup = await file.path();
  await page.getByRole("button", { name: "Delete Timeline card" }).click();
  await page.getByRole("button", { name: "Delete idea", exact: true }).click();
  await expect(page.locator(".idea-card")).toHaveCount(0);
  await page
    .getByLabel("Import notebook", { exact: true })
    .setInputFiles(backup!);
  await expect(page.locator(".idea-card")).toHaveCount(1);
  await expect(page.locator(".idea-status")).toHaveText("Exploring");
  await page
    .getByLabel("Import notebook", { exact: true })
    .setInputFiles(backup!);
  await expect(page.locator(".idea-card")).toHaveCount(1);
  await page.getByLabel("Import notebook", { exact: true }).setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.getByRole("status")).toContainText("not a Workbench v1");
  await expect(page.locator(".idea-card")).toHaveCount(1);
});
test("malformed links and corrupt storage recover safely", async ({ page }) => {
  await page.goto("./#/component/budget-pulse?v=%7Bbad");
  await expect(
    page.getByRole("slider", { name: "Budget used", exact: true }),
  ).toHaveValue("64");
  await page.goto(
    "./#/component/budget-pulse?v=" +
      encodeURIComponent(
        JSON.stringify({ budget: 999, accent: "bad", title: "okay" }),
      ),
  );
  await expect(
    page.getByRole("slider", { name: "Budget used", exact: true }),
  ).toHaveValue("100");
  await page.evaluate(() => localStorage.setItem("nc-workbench:v1", "broken"));
  await page.reload();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("nc-workbench:v1")),
  ).toBe("broken");
  await page.goto("./#/component/does-not-exist");
  await expect(
    page.getByRole("heading", { name: "That experiment isn’t here." }),
  ).toBeVisible();
});
test("keyboard, mobile and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#/component/model-selector");
  await page.getByRole("radio", { name: /Sonnet/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /Deep/ })).toBeChecked();
  await page.getByRole("button", { name: "Continue with Deep" }).click();
  await expect(
    page.getByRole("button", { name: "Task routed to Deep" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("button", { name: /All experiments/ }).click();
  await expect(page.locator(".experiment-card")).toHaveCount(6);
  await expect(page.locator(".demo-stage").first()).toHaveAttribute(
    "data-reduced",
    "true",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});
test("all component pages run and expose accessible controls", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const id of [
      "budget-pulse",
      "signal-field",
      "model-selector",
      "card-stack",
      "magnetic-action",
      "type-reveal",
    ]) {
      await page.goto(`./#/component/${id}`);
      await expect(page.locator(".demo-stage")).toBeVisible();
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        result.violations.map((v) => ({
          id: v.id,
          targets: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});

test("theme follows the system, preserves edits, and remembers an explicit choice", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./#/component/budget-pulse");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByLabel("Card title").fill("Keep this edit");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByLabel("Card title")).toHaveValue("Keep this edit");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const other = await context.newPage();
  await other.goto("./");
  await expect(other.locator("html")).toHaveAttribute("data-theme", "dark");
  await other.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("link", { name: "Presentation mode" }).click();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "Back to workbench" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("theme still switches without browser storage and fits mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("Storage blocked");
    };
    Storage.prototype.setItem = () => {
      throw new Error("Storage blocked");
    };
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
