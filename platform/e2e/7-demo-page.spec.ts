import { expect, test } from "@playwright/test";

test("the demo page leads with the note and links to each step", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Thank the person, not the till" })).toBeVisible();
  await expect(page.getByText("A tip only if they choose")).toBeVisible();
  await expect(page.getByText(/0x[0-9a-f]/)).toHaveCount(0);
  await page.getByRole("link", { name: "Open Maya's page" }).click();
  await expect(page.getByLabel(/note/i).first()).toBeVisible();
});
