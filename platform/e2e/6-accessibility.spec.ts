import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The pages every customer sees. Any serious or critical accessibility problem fails the test.
async function seriousProblems(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")})`);
}

for (const [name, path] of [
  ["venue page", "/v/demo-cafe"],
  ["staff tip page", "/tip/de30b002-0000-4000-8000-000000000001"],
  ["staff tip page with card fee option", "/tip/de30b002-0000-4000-8000-000000000002"],
  ["privacy page", "/privacy"],
  ["shared thank-yous page", "/thanks/demo-maya-thank-yous-001"],
  ["demo page", "/demo"]
] as const) {
  test(`${name} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    expect(await seriousProblems(page)).toEqual([]);
  });
}

test("thank-you page has no serious accessibility problems", async ({ page }) => {
  await page.goto("/tip/de30b002-0000-4000-8000-000000000001");
  await page.locator("label", { hasText: "£5" }).first().click();
  await page.getByLabel(/Your note/).fill("Thank you");
  await page.getByRole("button", { name: /Send|Continue/ }).click();
  await expect(page).toHaveURL(/\/success\?event=/);
  expect(await seriousProblems(page)).toEqual([]);
});
