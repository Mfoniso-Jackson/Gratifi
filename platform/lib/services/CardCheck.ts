import type Stripe from "stripe";

/**
 * Proof that a customer paid for a tip, for data requests. Customers give the last 4 digits of the
 * card they paid with. We compare them with the card Stripe holds for each tip, so notes are only
 * sent to (or deleted for) the person who paid. Apple Pay and Google Pay can show a different
 * "device" number on the receipt, so either set of digits is accepted.
 */
export type CardDigits = Map<string, string[]>;

/** Looks up a payment in Stripe, or "demo" to use the sample card digits. */
export type IntentRetriever = ((id: string) => Promise<Stripe.PaymentIntent>) | "demo";

/** In demo mode every sample tip was paid with Stripe's test card, ending 4242. */
export const DEMO_CARD_LAST4 = "4242";

export function cardDigitsFromIntent(intent: Stripe.PaymentIntent): string[] {
  const charge = intent.latest_charge;
  const card = typeof charge === "object" && charge ? charge.payment_method_details?.card : null;
  if (!card) return [];
  return [card.last4, card.wallet?.dynamic_last4].filter((d): d is string => typeof d === "string" && /^\d{4}$/.test(d));
}

/** The card digits for each payment, looked up from Stripe. A failed lookup gives no digits, so that tip can't be released. */
export async function lookUpCardDigits(
  intentIds: string[],
  retrieve: IntentRetriever
): Promise<CardDigits> {
  const digits: CardDigits = new Map();
  for (const id of new Set(intentIds)) {
    if (retrieve === "demo") {
      digits.set(id, [DEMO_CARD_LAST4]);
      continue;
    }
    try {
      digits.set(id, cardDigitsFromIntent(await retrieve(id)));
    } catch {
      digits.set(id, []);
    }
  }
  return digits;
}

/** Whether a tip was paid with the card the customer named. No digits given means no match. */
export function paidWithCard(tip: { stripe_payment_intent_id?: string | null }, cardLast4: string | null, digits: CardDigits) {
  if (!cardLast4 || !tip.stripe_payment_intent_id) return false;
  return (digits.get(tip.stripe_payment_intent_id) ?? []).includes(cardLast4);
}

/** Keeps only the tips an admin may send or erase for a customer: ones paid with the card they named. */
export async function verifiedCustomerTipIds(
  db: any,
  tipIds: string[],
  cardLast4: string | null,
  retrieve: IntentRetriever
): Promise<string[]> {
  if (tipIds.length === 0 || !cardLast4) return [];
  const tips = ((await db.from("recognition_events").select("id, stripe_payment_intent_id").in("id", tipIds)).data ?? []) as Array<{
    id: string;
    stripe_payment_intent_id: string | null;
  }>;
  const digits = await lookUpCardDigits(tips.map((t) => t.stripe_payment_intent_id).filter(Boolean) as string[], retrieve);
  return tips.filter((t) => paidWithCard(t, cardLast4, digits)).map((t) => t.id);
}
