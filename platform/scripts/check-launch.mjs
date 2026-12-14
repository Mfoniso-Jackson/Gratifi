// Checks a deployment is ready for real tips: settings, database changes, and the Stripe webhook.
//
//   npm run check:launch            live launch (needs Stripe live keys)
//   npm run check:launch -- --test  the test run (Stripe test keys are fine)
//
// Run it with the deployment's settings loaded, for example after `vercel env pull .env.production.local`:
//   node --env-file=.env.production.local scripts/check-launch.mjs
// It only reads. It changes nothing in the database or in Stripe.
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { databaseChecks, missedTipsCheck, POLICY_ONLY_MIGRATIONS, settingsChecks, summarise, webhookCheck } from "./launch-checks.mjs";

const stage = process.argv.includes("--test") ? "test" : "live";
const env = process.env;
const checks = settingsChecks(env, stage);
let service = null;

if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  const options = { auth: { persistSession: false } };
  service = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, options);
  const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
  try {
    checks.push(...(await databaseChecks(service, anon)));
  } catch (error) {
    checks.push({ name: "Database", status: "fail", detail: `Couldn't connect: ${error.message}` });
  }
} else {
  checks.push({ name: "Database", status: "fail", detail: "Skipped: Supabase settings are missing." });
}

if (env.STRIPE_SECRET_KEY) {
  try {
    const stripe = new Stripe(env.STRIPE_SECRET_KEY);
    const endpoints = await stripe.webhookEndpoints.list({ limit: 100 });
    checks.push(webhookCheck(endpoints.data, env.NEXT_PUBLIC_APP_URL));
    if (service) {
      // Compare the last week of paid tips in Stripe with what GratiFi recorded.
      const since = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60;
      const sessions = [];
      for await (const session of stripe.checkout.sessions.list({ created: { gte: since }, limit: 100 })) {
        sessions.push(session);
        if (sessions.length >= 1000) break;
      }
      const intentIds = sessions.map((s) => (typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id)).filter(Boolean);
      const recorded = [];
      for (let i = 0; i < intentIds.length; i += 200) {
        const { data } = await service.from("recognition_events").select("stripe_payment_intent_id").in("stripe_payment_intent_id", intentIds.slice(i, i + 200));
        recorded.push(...(data ?? []).map((r) => r.stripe_payment_intent_id));
      }
      checks.push(missedTipsCheck(sessions, recorded));
    }
  } catch (error) {
    checks.push({ name: "Stripe webhook", status: "fail", detail: `Couldn't reach Stripe: ${error.message}` });
  }
}

checks.push({
  name: "Database changes to confirm by hand",
  status: "warn",
  detail: `Can't be checked from here. Confirm these were applied: ${POLICY_ONLY_MIGRATIONS.join(", ")}.`
});

const { text, ok } = summarise(checks);
console.log(`GratiFi launch check (${stage === "live" ? "live launch" : "test run"})\n`);
console.log(text);
process.exit(ok ? 0 : 1);
