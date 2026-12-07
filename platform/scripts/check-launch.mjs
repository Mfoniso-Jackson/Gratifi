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
import { databaseChecks, settingsChecks, summarise, webhookCheck } from "./launch-checks.mjs";

const stage = process.argv.includes("--test") ? "test" : "live";
const env = process.env;
const checks = settingsChecks(env, stage);

if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  const options = { auth: { persistSession: false } };
  const service = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, options);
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
    const endpoints = await new Stripe(env.STRIPE_SECRET_KEY).webhookEndpoints.list({ limit: 100 });
    checks.push(webhookCheck(endpoints.data, env.NEXT_PUBLIC_APP_URL));
  } catch (error) {
    checks.push({ name: "Stripe webhook", status: "fail", detail: `Couldn't reach Stripe: ${error.message}` });
  }
}

const { text, ok } = summarise(checks);
console.log(`GratiFi launch check (${stage === "live" ? "live launch" : "test run"})\n`);
console.log(text);
process.exit(ok ? 0 : 1);
