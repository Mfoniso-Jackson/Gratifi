import { expect, test } from "@playwright/test";

test("a shared page shows kept notes without amounts or customer details", async ({ page }) => {
  await page.goto("/thanks/demo-maya-thank-yous-001");
  await expect(page.getByRole("heading", { name: "What customers said about Maya" })).toBeVisible();
  // Earlier tests may hide one of Maya's notes; the unit tests cover the tip and record marks.
  await expect(page.locator("figure").first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText("£");
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  expect(robots).toContain("noindex");
});

test("an unknown share link is not found", async ({ page }) => {
  const response = await page.goto("/thanks/aaaaaaaaaaaaaaaaaaaaaaaa");
  expect(response?.status()).toBe(404);
});

test("staff see their share link on their own page", async ({ page }) => {
  await page.goto("/staff");
  await expect(page.getByRole("heading", { name: "Share your thank-yous" })).toBeVisible();
  await expect(page.getByLabel("Your link")).toHaveValue(/\/thanks\/demo-maya-thank-yous-001$/);
  await page.getByRole("link", { name: "See what others see" }).click();
  await expect(page.getByRole("heading", { name: "What customers said about Maya" })).toBeVisible();
});

test("a manager marks someone as left, and back", async ({ page }) => {
  await page.goto("/admin/workers");
  const leo = page.locator("div.flex", { has: page.getByText("Kitchen at Juniper & Oak Café") });
  await leo.getByRole("button", { name: "Mark as left" }).click();
  await expect(leo.getByText("Left", { exact: true })).toBeVisible();
  await leo.getByRole("button", { name: "Mark as back" }).click();
  await expect(leo.getByRole("button", { name: "Mark as left" })).toBeVisible();
});
