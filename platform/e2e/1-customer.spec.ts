import { expect, test } from "@playwright/test";

test("home page explains GratiFi to venues", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Let customers thank the people who served them." })).toBeVisible();
  await expect(page.getByText("Demo mode")).toBeVisible();
});

test("a customer tips toward a staff member's dream and sees the thank-you page", async ({ page }) => {
  await page.goto("/v/demo-cafe?src=qr");
  await expect(page.getByRole("heading", { name: "Juniper & Oak Café" })).toBeVisible();
  await page.getByRole("link", { name: /Maya/ }).click();

  await expect(page.getByRole("heading", { name: "Thank Maya" })).toBeVisible();
  await page.locator("label", { hasText: "£10" }).click();
  await expect(page.getByText(/takes Maya to \d+% of the goal/)).toBeVisible();
  await page.getByLabel(/Your note/).fill("Brilliant flat white");
  await page.getByRole("button", { name: "Send £10 to Maya's dream" }).click();

  await expect(page).toHaveURL(/\/success\?event=/);
  await expect(page.getByText("£10.00 to Maya")).toBeVisible();
  await expect(page.getByText("“Brilliant flat white”")).toBeVisible();
  await expect(page.getByText(/You moved Maya from \d+% to \d+%/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Get GratiFi for your venue" })).toHaveAttribute("href", "/for-venues?ref=juniper1");
});

test("a customer can add the card fee so the full tip reaches staff", async ({ page }) => {
  await page.goto("/tip/de30b002-0000-4000-8000-000000000002");
  await expect(page.getByRole("heading", { name: "Thank Tom" })).toBeVisible();
  // A tip is optional: with no amount chosen, the button sends a note.
  await expect(page.getByRole("button", { name: "Send note to Tom" })).toBeVisible();
  // No amount is pre-selected, and the card-fee option waits until one is chosen.
  await expect(page.locator('input[name="amountPence"]:checked')).toHaveCount(0);
  await expect(page.getByText("for the card fee")).toHaveCount(0);
  await page.locator("label", { hasText: "£5" }).first().click();
  await page.getByLabel("Add 28p for the card fee so Tom gets the full £5").check();
  await expect(page.getByRole("button", { name: "Continue to payment · £5.28" })).toBeVisible();
  await page.locator("label", { hasText: "£3" }).first().click();
  await expect(page.getByRole("button", { name: "Continue to payment · £3.25" })).toBeVisible();
});

test("the tip page asks for the note before the amount", async ({ page }) => {
  await page.goto("/tip/de30b002-0000-4000-8000-000000000002");
  const note = await page.getByRole("textbox", { name: /Your note/ }).boundingBox();
  const amounts = await page.getByText("Add a tip").boundingBox();
  expect(note!.y).toBeLessThan(amounts!.y);
});

test("a customer sends a note without a tip, and the manager can remove it", async ({ page }) => {
  await page.goto("/tip/de30b002-0000-4000-8000-000000000002?src=qr");
  // An empty note can't be sent on its own.
  await page.getByRole("button", { name: "Send note to Tom" }).click();
  await expect(page).toHaveURL(/\/tip\//);
  await page.getByLabel(/Your note/).fill("Thanks for the lovely chat, Tom");
  await page.getByRole("button", { name: "Send note to Tom" }).click();

  await expect(page).toHaveURL(/\/success\?note=/);
  await expect(page.getByRole("heading", { name: "Your note is on its way to Tom" })).toBeVisible();
  await expect(page.getByText("“Thanks for the lovely chat, Tom”")).toBeVisible();
  await expect(page.getByText(/£/)).toHaveCount(0);

  await page.goto("/admin/events");
  const row = page.getByRole("row", { name: /Thanks for the lovely chat, Tom/ });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Remove note to Tom" }).click();
  await expect(page.getByText("Thanks for the lovely chat, Tom")).toHaveCount(0);
});

test("staff see notes sent without a tip among their thank-yous", async ({ page }) => {
  await page.goto("/staff");
  await expect(page.getByRole("paragraph").filter({ hasText: "“No tip today, but you turned my whole morning around. Thank you!”" })).toBeVisible();
});

test("choosing an amount and then No tip goes back to a free note", async ({ page }) => {
  await page.goto("/tip/de30b002-0000-4000-8000-000000000002");
  await page.locator("label", { hasText: "£5" }).first().click();
  await expect(page.getByRole("button", { name: "Continue to payment" })).toBeVisible();
  await page.locator("label", { hasText: "No tip" }).click();
  await expect(page.getByRole("button", { name: "Send note to Tom" })).toBeVisible();
  await expect(page.getByText("Free to send")).toBeVisible();
});

test("an unknown venue shows a not-found page", async ({ page }) => {
  const response = await page.goto("/v/no-such-venue");
  expect(response?.status()).toBe(404);
});

test("pages fit a phone screen", async ({ browser }) => {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await phone.newPage();
  for (const path of ["/", "/v/demo-cafe", "/for-venues", "/dreams", "/privacy/requests"]) {
    await page.goto(path);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, `${path} scrolls sideways`).toBeLessThanOrEqual(390);
  }
  await phone.close();
});

test("privacy notice and terms are linked from every public page", async ({ page }) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy notice" })).toBeVisible();
  await expect(page.getByText("Draft for legal review.")).toBeVisible();
  await page.locator("footer").getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { name: "Terms", exact: true })).toBeVisible();
});

test("staff keep a note they love, and can let it go again", async ({ page }) => {
  await page.goto("/staff");
  const kept = page.getByRole("region", { name: "Notes you've kept" });
  await expect(kept).toBeVisible();
  await expect(kept.getByText("“No tip today, but you turned my whole morning around. Thank you!”")).toBeVisible();

  const first = page.getByRole("button", { name: "Keep this one" }).first();
  await first.click();
  await expect(page.getByRole("button", { name: "Kept", pressed: true })).toHaveCount(3);
  await page.getByRole("button", { name: "Kept", pressed: true }).last().click();
  await expect(page.getByRole("button", { name: "Kept", pressed: true })).toHaveCount(2);
});

test("note starters help a customer begin their note, and they can add their own words", async ({ page }) => {
  await page.goto("/tip/de30b002-0000-4000-8000-000000000002");
  const ideas = page.getByRole("group", { name: "Ideas to start your note" });
  await ideas.getByRole("button", { name: "Add “So patient with me.” to your note" }).click();
  await ideas.getByRole("button", { name: "Add “You made my day.” to your note" }).click();
  await expect(page.getByLabel(/Your note/)).toHaveValue("So patient with me. You made my day.");
  // Nothing is chosen for them: no amount is selected by tapping a starter.
  await expect(page.locator('input[name="amountPence"]:checked')).toHaveCount(0);
});
