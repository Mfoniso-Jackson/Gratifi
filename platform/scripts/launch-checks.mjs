// The checks behind `npm run check:launch`. Kept free of network calls where possible so they can be tested.
// Each check returns { name, status: "pass" | "warn" | "fail", detail }.

export const LEGAL_KEYS = [
  "GRATIFI_LEGAL_COMPANY_NAME",
  "GRATIFI_LEGAL_COMPANY_NUMBER",
  "GRATIFI_LEGAL_ADDRESS",
  "GRATIFI_LEGAL_JURISDICTION",
  "GRATIFI_LEGAL_PRIVACY_EMAIL",
  "GRATIFI_LEGAL_CONTACT_EMAIL",
  "GRATIFI_LEGAL_ICO_NUMBER",
  "GRATIFI_LEGAL_DATA_REGION",
  "GRATIFI_LEGAL_UPDATED"
];

const REQUIRED = [
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "CHAIN_ID",
  "CHAIN_OPERATOR_PRIVATE_KEY",
  "GRATIFI_PROTOCOL_CONTRACT_ADDRESS"
];

/** Columns or tables each database change adds. A failed select means the change isn't applied. */
export const MIGRATION_PROBES = [
  { migration: "014_hash_salt", table: "recognition_salts", columns: "recognition_id" },
  { migration: "015_payment_adjustments", table: "payment_adjustments", columns: "id" },
  { migration: "017_data_request_card_check", table: "data_requests", columns: "card_last4" },
  { migration: "018_pilot_scorecard", table: "staff_tip_views", columns: "worker_id" },
  { migration: "018_pilot_scorecard", table: "venues", columns: "owner_would_pay" },
  { migration: "018_pilot_scorecard", table: "recognition_events", columns: "note_hidden_at" },
  { migration: "020_thank_you_notes", table: "thank_you_notes", columns: "id" },
  { migration: "022_kept_notes", table: "kept_notes", columns: "id" },
  { migration: "023_thank_you_shares", table: "thank_you_shares", columns: "token" }
];

/** Migrations that only change who can read what, or a column's rules. A read can't detect them, so they're listed for the person to confirm. */
export const POLICY_ONLY_MIGRATIONS = ["019_staff_views_admin_only", "021_dreams_without_cost"];

const pass = (name, detail = "") => ({ name, status: "pass", detail });
const warn = (name, detail) => ({ name, status: "warn", detail });
const fail = (name, detail) => ({ name, status: "fail", detail });

/** Settings checks: no network needed. `stage` is "test" (test run with Stripe test keys) or "live". */
export function settingsChecks(env, stage = "live") {
  const checks = [];
  const missing = REQUIRED.filter((key) => !env[key]);
  checks.push(missing.length ? fail("Required settings", `Missing ${missing.join(", ")}`) : pass("Required settings"));

  const url = env.NEXT_PUBLIC_APP_URL ?? "";
  if (!/^https:\/\//.test(url) || /localhost|127\.0\.0\.1/.test(url)) {
    checks.push(fail("App address", `NEXT_PUBLIC_APP_URL is "${url || "not set"}". Use the real https address: QR codes, Stripe and the sitemap use it.`));
  } else checks.push(pass("App address", url));

  const key = env.STRIPE_SECRET_KEY ?? "";
  if (stage === "live" && !key.startsWith("sk_live_") && !key.startsWith("rk_live_")) {
    checks.push(fail("Stripe live mode", "STRIPE_SECRET_KEY is not a live key. Real tips need live mode."));
  } else if (stage === "test" && key.includes("_live_")) {
    checks.push(warn("Stripe test mode", "This is a live key. Use test keys for the test run."));
  } else checks.push(pass(stage === "live" ? "Stripe live mode" : "Stripe test mode"));

  checks.push(env.GRATIFI_DEMO_MODE === "true" ? fail("Demo mode off", "GRATIFI_DEMO_MODE is true: admin pages are open and payments are simulated.") : pass("Demo mode off"));
  checks.push(
    env.GRATIFI_SPONSORS_ENABLED === "true"
      ? fail("Sponsors switched off", "GRATIFI_SPONSORS_ENABLED is true. Sponsors and the Dream Fund stay off until the legal review clears them.")
      : pass("Sponsors switched off")
  );
  if (["1284", "1287"].includes(env.CHAIN_ID ?? "")) checks.push(fail("Blockchain network", "CHAIN_ID points at Moonbeam, which has shut down. Use 8453 (Base)."));
  else if (stage === "live" && env.CHAIN_ID && env.CHAIN_ID !== "8453") checks.push(warn("Blockchain network", `CHAIN_ID is ${env.CHAIN_ID}; live tips should use 8453 (Base).`));
  else checks.push(pass("Blockchain network"));

  const legalMissing = LEGAL_KEYS.filter((k) => !env[k]?.trim());
  if (legalMissing.length) checks.push(warn("Privacy and terms details", `Not set: ${legalMissing.join(", ")}. The pages show [square brackets] until they are.`));
  else if (env.GRATIFI_LEGAL_APPROVED !== "true") checks.push(warn("Privacy and terms details", "All set. GRATIFI_LEGAL_APPROVED isn't true yet, so the pages still say draft."));
  else checks.push(pass("Privacy and terms details"));
  return checks;
}

/** Database checks: needs a service client (to see columns) and a public client (to prove 016 closed reads). */
export async function databaseChecks(service, anon) {
  const checks = [];
  const failed = new Map();
  for (const probe of MIGRATION_PROBES) {
    const { error } = await service.from(probe.table).select(probe.columns).limit(1);
    if (error) failed.set(probe.migration, `${failed.get(probe.migration) ? failed.get(probe.migration) + "; " : ""}${probe.table}.${probe.columns}: ${error.message}`);
  }
  for (const migration of [...new Set(MIGRATION_PROBES.map((p) => p.migration))]) {
    checks.push(failed.has(migration) ? fail(`Database change ${migration}`, `Not applied (${failed.get(migration)})`) : pass(`Database change ${migration}`));
  }

  // 016: the public key must not read venue or staff rows without a signed-in session.
  const leaks = [];
  for (const table of ["venues", "workers"]) {
    const { data, error } = await anon.from(table).select("id").limit(1);
    if (!error && (data ?? []).length > 0) leaks.push(table);
  }
  checks.push(
    leaks.length
      ? fail("Database change 016_close_public_reads", `The public key can still read ${leaks.join(" and ")}. Apply migration 016.`)
      : pass("Database change 016_close_public_reads")
  );
  return checks;
}

/** Stripe checks: the webhook is registered at this app's address and listens for the events we handle. */
export function webhookCheck(endpoints, appUrl) {
  const target = new URL("/api/stripe/webhook", appUrl || "http://localhost").toString();
  const endpoint = endpoints.find((e) => e.url === target && e.status === "enabled");
  if (!endpoint) return fail("Stripe webhook", `No enabled webhook at ${target}. Add it in Stripe (see docs/stripe-webhooks.md).`);
  const needed = [
    "checkout.session.completed",
    "charge.refunded",
    "charge.dispute.created",
    "charge.dispute.closed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted"
  ];
  const events = endpoint.enabled_events ?? [];
  const missing = events.includes("*") ? [] : needed.filter((e) => !events.includes(e));
  return missing.length ? warn("Stripe webhook", `Registered, but not listening for ${missing.join(", ")}.`) : pass("Stripe webhook", target);
}

/**
 * Paid tips Stripe knows about that never reached GratiFi: the sign of a broken webhook.
 * `sessions` are recent paid tip checkouts from Stripe; `recordedIntentIds` are the payments GratiFi saved.
 * Sessions from the last few minutes are skipped, because the webhook can land a moment after payment.
 */
export function missedTipsCheck(sessions, recordedIntentIds, now = Date.now()) {
  const recorded = new Set(recordedIntentIds);
  const settled = sessions.filter(
    (s) => s.mode === "payment" && s.payment_status === "paid" && s.metadata?.workerId && now / 1000 - s.created > 10 * 60
  );
  const intentOf = (s) => (typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id);
  const missing = settled.filter((s) => !recorded.has(intentOf(s)));
  if (settled.length === 0) return warn("Tips reaching GratiFi", "No paid tips in the last 7 days to check. Make a test tip, then run this again.");
  if (missing.length) {
    return fail(
      "Tips reaching GratiFi",
      `${missing.length} of ${settled.length} paid tips in the last 7 days aren't in GratiFi (for example ${intentOf(missing[0])}). Check the webhook in Stripe: Developers, Webhooks, recent deliveries.`
    );
  }
  return pass("Tips reaching GratiFi", `All ${settled.length} paid tips in the last 7 days were recorded`);
}

export function summarise(checks) {
  const icon = { pass: "✓", warn: "!", fail: "✗" };
  const lines = checks.map((c) => `${icon[c.status]} ${c.name}${c.detail ? `: ${c.detail}` : ""}`);
  const failures = checks.filter((c) => c.status === "fail").length;
  const warnings = checks.filter((c) => c.status === "warn").length;
  lines.push("", failures ? `${failures} problem(s) to fix before launch, ${warnings} warning(s).` : `Ready, with ${warnings} warning(s).`);
  return { text: lines.join("\n"), ok: failures === 0 };
}
