import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module shared with the command-line script
import { databaseChecks, LEGAL_KEYS, missedTipsCheck, settingsChecks, summarise, webhookCheck } from "../scripts/launch-checks.mjs";

const READY: Record<string, string> = {
  NEXT_PUBLIC_APP_URL: "https://gratifi.example",
  NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  STRIPE_SECRET_KEY: "sk_live_x",
  STRIPE_WEBHOOK_SECRET: "whsec_x",
  CHAIN_ID: "8453",
  CHAIN_OPERATOR_PRIVATE_KEY: "0x1",
  GRATIFI_PROTOCOL_CONTRACT_ADDRESS: "0x2",
  GRATIFI_LEGAL_APPROVED: "true",
  ...Object.fromEntries(LEGAL_KEYS.map((k: string) => [k, "set"]))
};

type Check = { name: string; status: string };
const byName = (checks: Check[], name: string) => checks.find((c) => c.name === name)?.status;

/** A fake Supabase client: tables listed in `missing` error, `rows` says what a select returns. */
function fakeDb(missing: string[] = [], rows: Record<string, unknown[]> = {}) {
  return {
    from: (table: string) => ({
      select: (columns: string) => ({
        limit: async () =>
          missing.includes(`${table}.${columns}`) ? { data: null, error: { message: "does not exist" } } : { data: rows[table] ?? [], error: null }
      })
    })
  };
}

describe("launch check", () => {
  it("passes a ready live deployment", () => {
    const checks = settingsChecks(READY, "live");
    expect(checks.every((c: Check) => c.status === "pass")).toBe(true);
  });

  it("fails on test keys, localhost, demo mode or sponsors switched on", () => {
    const checks = settingsChecks(
      { ...READY, STRIPE_SECRET_KEY: "sk_test_x", NEXT_PUBLIC_APP_URL: "http://localhost:3000", GRATIFI_DEMO_MODE: "true", GRATIFI_SPONSORS_ENABLED: "true" },
      "live"
    );
    for (const name of ["Stripe live mode", "App address", "Demo mode off", "Sponsors switched off"]) expect(byName(checks, name)).toBe("fail");
    expect(byName(settingsChecks({ ...READY, STRIPE_SECRET_KEY: "sk_test_x" }, "test"), "Stripe test mode")).toBe("pass");
  });

  it("warns while the legal details are missing or unapproved", () => {
    expect(byName(settingsChecks({ ...READY, GRATIFI_LEGAL_ICO_NUMBER: "" }), "Privacy and terms details")).toBe("warn");
    expect(byName(settingsChecks({ ...READY, GRATIFI_LEGAL_APPROVED: "" }), "Privacy and terms details")).toBe("warn");
  });

  it("finds database changes that haven't been applied, and public reads left open", async () => {
    const ok = await databaseChecks(fakeDb(), fakeDb());
    expect(ok.every((c: Check) => c.status === "pass")).toBe(true);
    const bad = await databaseChecks(fakeDb(["data_requests.card_last4"]), fakeDb([], { venues: [{ id: "v" }] }));
    expect(byName(bad, "Database change 017_data_request_card_check")).toBe("fail");
    expect(byName(bad, "Database change 016_close_public_reads")).toBe("fail");
    expect(byName(bad, "Database change 018_pilot_scorecard")).toBe("pass");
  });

  it("checks the Stripe webhook points at this app", () => {
    const url = "https://gratifi.example/api/stripe/webhook";
    expect(webhookCheck([{ url, status: "enabled", enabled_events: ["*"] }], READY.NEXT_PUBLIC_APP_URL).status).toBe("pass");
    expect(webhookCheck([{ url, status: "enabled", enabled_events: ["checkout.session.completed"] }], READY.NEXT_PUBLIC_APP_URL).status).toBe("warn");
    expect(webhookCheck([{ url: "https://other.example/api/stripe/webhook", status: "enabled", enabled_events: ["*"] }], READY.NEXT_PUBLIC_APP_URL).status).toBe("fail");
  });

  it("only reports ready when nothing failed", () => {
    expect(summarise([{ name: "a", status: "pass" }, { name: "b", status: "warn", detail: "x" }]).ok).toBe(true);
    expect(summarise([{ name: "a", status: "fail", detail: "x" }]).ok).toBe(false);
  });
});

describe("missedTipsCheck", () => {
  const now = Date.UTC(2027, 1, 10) ;
  const old = now / 1000 - 3600;
  const tip = (id: string, extra: Record<string, unknown> = {}) => ({
    mode: "payment",
    payment_status: "paid",
    metadata: { workerId: "w1" },
    payment_intent: id,
    created: old,
    ...extra
  });

  it("passes when every paid tip was recorded", () => {
    expect(missedTipsCheck([tip("pi_1"), tip("pi_2")], ["pi_1", "pi_2"], now).status).toBe("pass");
  });

  it("fails when Stripe has a paid tip GratiFi never saved", () => {
    const check = missedTipsCheck([tip("pi_1"), tip("pi_2")], ["pi_1"], now);
    expect(check.status).toBe("fail");
    expect(check.detail).toContain("pi_2");
  });

  it("ignores unpaid sessions, billing sessions and tips from the last few minutes", () => {
    const sessions = [
      tip("pi_unpaid", { payment_status: "unpaid" }),
      tip("pi_sub", { mode: "subscription" }),
      tip("pi_venue", { metadata: {} }),
      tip("pi_new", { created: now / 1000 - 60 })
    ];
    expect(missedTipsCheck(sessions, [], now).status).toBe("warn");
  });

  it("reads an expanded payment intent", () => {
    expect(missedTipsCheck([tip("x", { payment_intent: { id: "pi_9" } })], ["pi_9"], now).status).toBe("pass");
  });
});
