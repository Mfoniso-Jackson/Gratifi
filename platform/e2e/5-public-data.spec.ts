import { expect, test } from "@playwright/test";

const JUNIPER = "de30a001-0000-4000-8000-000000000001";

test("the public API shows only public venue and staff fields", async ({ request }) => {
  const venues = await (await request.get("/api/v1/venues")).json();
  const venue = JSON.stringify(venues);
  expect(venue).toContain("Juniper");
  for (const secret of ["contact_email", "contact_phone", "owner_feedback", "stripe_account_id", "referral_code"]) {
    expect(venue).not.toContain(secret);
  }

  const workers = await (await request.get(`/api/v1/workers?venueId=${JUNIPER}`)).json();
  const staff = JSON.stringify(workers);
  expect(staff).toContain("display_name");
  expect(staff).not.toContain("user_id");
});

test("the venue API ignores Stripe and contact fields", async ({ request }) => {
  const response = await request.post("/api/v1/venues", {
    data: { slug: "api-check-venue", name: "API Check Venue", stripe_account_id: "acct_attacker", contact_email: "x@example.com" }
  });
  expect(response.status()).toBe(201);
  const body = JSON.stringify(await response.json());
  expect(body).toContain("API Check Venue");
  expect(body).not.toContain("acct_attacker");
  expect(body).not.toContain("x@example.com");
});

test("search engines get a sitemap of public pages and are kept out of staff and admin pages", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  for (const path of ["/admin", "/staff", "/tip", "/api"]) expect(robots).toContain(`Disallow: ${path}`);
  expect(robots).toContain("/sitemap.xml");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/for-venues");
  expect(sitemap).not.toContain("/tip/");
  expect(sitemap).not.toContain("/admin");
});
