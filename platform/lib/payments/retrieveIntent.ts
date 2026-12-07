import Stripe from "stripe";
import { isDemoMode } from "@/lib/demo/mode";
import type { IntentRetriever } from "@/lib/services/CardCheck";

/** Retrieves a payment with its charge (for card digits). Demo mode has no Stripe, so it uses sample digits. */
export function intentRetriever(): IntentRetriever {
  if (isDemoMode()) return "demo";
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "");
  return (id) => stripe.paymentIntents.retrieve(id, { expand: ["latest_charge"] });
}
